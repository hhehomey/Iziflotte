"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { PostgrestError } from "@supabase/supabase-js";
import { creerClientServeur } from "@/lib/supabase/server";
import { enregistrerPhotoVehicule } from "@/lib/photos";
import { lireKilometrage, validerVehicule } from "@/lib/vehicules";

export type EtatAction = { erreur?: string; message?: string };

function messageErreur(e: PostgrestError): string {
  if (e.message?.includes("limite_formule_gratuite")) {
    return "La formule gratuite permet de suivre 1 véhicule actif. Archivez l'ancien véhicule, ou écrivez-nous pour rejoindre le pilote PME (gratuit, sans limite).";
  }
  if (e.code === "23505") return "Un de vos véhicules actifs porte déjà cette immatriculation.";
  if (e.code === "23503") return "Ce véhicule a déjà un historique (échéances ou dépenses) : archivez-le plutôt que de le supprimer.";
  if (e.code === "23514") return "Une des valeurs saisies n'est pas acceptée. Vérifiez le formulaire.";
  return "L'enregistrement n'a pas abouti. Vérifiez votre connexion et réessayez.";
}

function estUuid(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

export async function creerVehicule(_: EtatAction, donnees: FormData): Promise<EtatAction> {
  const v = validerVehicule(donnees);
  if (!v.ok) return { erreur: v.erreur };

  const kmTexte = String(donnees.get("kilometrage") ?? "").trim();
  const km = kmTexte ? lireKilometrage(kmTexte) : null;
  if (kmTexte && km === null) return { erreur: "Kilométrage invalide : un nombre entier de kilomètres." };

  const supabase = await creerClientServeur();
  const { data, error } = await supabase.from("vehicules").insert(v.vehicule).select("id").single();
  if (error) return { erreur: messageErreur(error) };

  if (km !== null) {
    await supabase.from("releves_km").insert({ vehicule_id: data.id, kilometrage: km });
  }
  const erreurPhoto = await enregistrerPhotoVehicule(supabase, data.id, donnees.get("photo"));
  revalidatePath("/vehicules");
  redirect(`/vehicules/${data.id}${erreurPhoto ? "?photo=echec" : ""}`);
}

export async function modifierVehicule(id: string, _: EtatAction, donnees: FormData): Promise<EtatAction> {
  if (!estUuid(id)) return { erreur: "Véhicule introuvable." };
  const v = validerVehicule(donnees);
  if (!v.ok) return { erreur: v.erreur };

  const supabase = await creerClientServeur();
  const { data: avant } = await supabase.from("vehicules").select("photo_chemin").eq("id", id).maybeSingle<{ photo_chemin: string | null }>();
  const { error } = await supabase.from("vehicules").update(v.vehicule).eq("id", id);
  if (error) return { erreur: messageErreur(error) };
  const erreurPhoto = await enregistrerPhotoVehicule(supabase, id, donnees.get("photo"), avant?.photo_chemin ?? null);
  if (erreurPhoto) return { erreur: erreurPhoto };
  revalidatePath("/vehicules");
  redirect(`/vehicules/${id}`);
}

export async function ajouterReleve(id: string, _: EtatAction, donnees: FormData): Promise<EtatAction> {
  if (!estUuid(id)) return { erreur: "Véhicule introuvable." };
  const km = lireKilometrage(String(donnees.get("kilometrage") ?? ""));
  if (km === null) return { erreur: "Saisissez le kilométrage affiché au compteur." };
  const date = String(donnees.get("releve_le") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { erreur: "Date invalide." };

  const supabase = await creerClientServeur();
  const { error } = await supabase.from("releves_km").insert({ vehicule_id: id, kilometrage: km, releve_le: date });
  if (error) return { erreur: messageErreur(error) };
  revalidatePath(`/vehicules/${id}`);
  return { message: "Kilométrage enregistré." };
}

export async function supprimerReleve(vehiculeId: string, releveId: string) {
  if (!estUuid(vehiculeId) || !estUuid(releveId)) return;
  const supabase = await creerClientServeur();
  await supabase.from("releves_km").delete().eq("id", releveId);
  revalidatePath(`/vehicules/${vehiculeId}`);
}

export async function archiverVehicule(id: string, _: EtatAction): Promise<EtatAction> {
  if (!estUuid(id)) return { erreur: "Véhicule introuvable." };
  const supabase = await creerClientServeur();
  const { error } = await supabase.from("vehicules").update({ archive_le: new Date().toISOString() }).eq("id", id);
  if (error) return { erreur: messageErreur(error) };
  revalidatePath("/vehicules");
  revalidatePath(`/vehicules/${id}`);
  return { message: "Véhicule archivé. Son historique reste consultable." };
}

export async function desarchiverVehicule(id: string, _: EtatAction): Promise<EtatAction> {
  if (!estUuid(id)) return { erreur: "Véhicule introuvable." };
  const supabase = await creerClientServeur();
  const { error } = await supabase.from("vehicules").update({ archive_le: null }).eq("id", id);
  if (error) return { erreur: messageErreur(error) };
  revalidatePath("/vehicules");
  revalidatePath(`/vehicules/${id}`);
  return { message: "Véhicule de nouveau actif." };
}

export async function supprimerVehicule(id: string, _: EtatAction): Promise<EtatAction> {
  if (!estUuid(id)) return { erreur: "Véhicule introuvable." };
  const supabase = await creerClientServeur();
  const { error, count } = await supabase.from("vehicules").delete({ count: "exact" }).eq("id", id);
  if (error) return { erreur: messageErreur(error) };
  if (!count) return { erreur: "Véhicule introuvable." };
  revalidatePath("/vehicules");
  redirect("/vehicules");
}
