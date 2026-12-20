"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { creerClientServeur } from "@/lib/supabase/server";
import { estDateValide, aujourdhuiBenin } from "@/lib/dates";
import { estCategorie, estUuid, TAILLE_MAX, TYPES_ACCEPTES, validerTitre } from "@/lib/documents";

export type ResultatDocument = { erreur?: string; id?: string };

// Appelée après l'envoi du fichier : vérifie que le fichier est bien dans le dossier de l'utilisateur,
// lit sa taille et son type réels dans le stockage (jamais ceux annoncés par le navigateur), puis l'enregistre.
export async function enregistrerDocument(saisie: {
  vehicule_id: string;
  categorie: string;
  titre: string;
  date_document: string;
  chemin: string;
}): Promise<ResultatDocument> {
  const titre = validerTitre(saisie.titre ?? "");
  if (!titre) return { erreur: "Donnez un titre au document (120 caractères maximum)." };
  if (!estCategorie(saisie.categorie)) return { erreur: "Choisissez une catégorie." };
  if (!estUuid(saisie.vehicule_id)) return { erreur: "Choisissez un véhicule." };
  const date = (saisie.date_document ?? "").trim();
  if (date && (!estDateValide(date) || date > aujourdhuiBenin())) return { erreur: "Date du document invalide (pas dans le futur)." };

  const supabase = await creerClientServeur();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { erreur: "Votre session a expiré. Reconnectez-vous." };

  const dossier = `${user.id}/${saisie.vehicule_id}`;
  const nom = saisie.chemin?.startsWith(`${dossier}/`) ? saisie.chemin.slice(dossier.length + 1) : "";
  if (!/^[0-9a-f-]{36}\.(pdf|jpg|png|webp|heic)$/.test(nom)) return { erreur: "Fichier introuvable. Recommencez l'envoi." };

  const { data: trouves } = await supabase.storage.from("documents").list(dossier, { search: nom, limit: 2 });
  const objet = trouves?.find((o) => o.name === nom);
  const taille = Number(objet?.metadata?.size ?? 0);
  const typeMime = String(objet?.metadata?.mimetype ?? "");
  if (!objet || taille <= 0) return { erreur: "Le fichier n'est pas arrivé en entier. Recommencez l'envoi." };
  if (taille > TAILLE_MAX || !TYPES_ACCEPTES[typeMime]) {
    await supabase.storage.from("documents").remove([saisie.chemin]);
    return { erreur: "Ce fichier n'est pas accepté (PDF ou photo, 50 Mo maximum)." };
  }

  const { data, error } = await supabase
    .from("documents")
    .insert({ vehicule_id: saisie.vehicule_id, categorie: saisie.categorie, titre, date_document: date || null, chemin: saisie.chemin, type_mime: typeMime, taille })
    .select("id")
    .single();
  if (error) {
    if (error.code === "23505") return { erreur: "Ce document est déjà enregistré." };
    await supabase.storage.from("documents").remove([saisie.chemin]);
    return { erreur: "L'enregistrement n'a pas abouti. Vérifiez votre connexion et réessayez." };
  }
  revalidatePath("/documents");
  revalidatePath(`/vehicules/${saisie.vehicule_id}`);
  return { id: data.id };
}

export async function supprimerDocument(id: string, _etat: { erreur?: string }): Promise<{ erreur?: string }> {
  if (!estUuid(id)) return { erreur: "Document introuvable." };
  const supabase = await creerClientServeur();
  const { data } = await supabase.from("documents").delete().eq("id", id).select("chemin, vehicule_id").maybeSingle<{ chemin: string; vehicule_id: string }>();
  if (data) {
    await supabase.storage.from("documents").remove([data.chemin]);
    revalidatePath(`/vehicules/${data.vehicule_id}`);
  }
  revalidatePath("/documents");
  redirect(data ? `/documents?vehicule=${data.vehicule_id}` : "/documents");
}
