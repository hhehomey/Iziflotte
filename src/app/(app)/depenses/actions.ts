"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { PostgrestError } from "@supabase/supabase-js";
import { lireMontantSaisi } from "@/lib/argent";
import { aujourdhuiBenin, estDateValide } from "@/lib/dates";
import { validerDepense } from "@/lib/depenses";
import { supprimerPhoto, televerserPhoto } from "@/lib/photos";
import { creerClientServeur } from "@/lib/supabase/server";
import { lireKilometrage } from "@/lib/vehicules";

export type EtatAction = { erreur?: string; message?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const OUTILS = { lireMontant: lireMontantSaisi, lireKilometrage, estDate: estDateValide };

function messageErreur(e: PostgrestError): string {
  if (e.code === "23505") return "Cette dépense est déjà enregistrée.";
  if (e.code === "23514") return "Une des valeurs saisies n'est pas acceptée. Vérifiez le formulaire.";
  return "L'enregistrement n'a pas abouti. Vérifiez votre connexion et réessayez.";
}

function rafraichir(vehiculeId: string) {
  revalidatePath("/");
  revalidatePath("/depenses");
  revalidatePath(`/vehicules/${vehiculeId}`);
}

export async function creerDepense(_: EtatAction, donnees: FormData): Promise<EtatAction> {
  const v = validerDepense(donnees, aujourdhuiBenin(), OUTILS);
  if (!v.ok) return { erreur: v.erreur };
  const supabase = await creerClientServeur();

  const envoi = await televerserPhoto(supabase, "recu", donnees.get("justificatif"));
  if (envoi && "erreur" in envoi) return { erreur: envoi.erreur };

  const { kilometrage, ...depense } = v.depense;
  const { data, error } = await supabase
    .from("depenses")
    .insert({ ...depense, kilometrage, justificatif_chemin: envoi?.chemin ?? null })
    .select("id")
    .single();
  if (error) {
    await supprimerPhoto(supabase, envoi?.chemin);
    if (error.code === "23505" && depense.cle_client) redirect(`/vehicules/${depense.vehicule_id}`);
    return { erreur: messageErreur(error) };
  }
  // Le kilométrage noté sur une dépense alimente aussi le suivi du compteur.
  if (kilometrage !== null) {
    await supabase.from("releves_km").insert({ vehicule_id: depense.vehicule_id, kilometrage, releve_le: depense.date_depense });
  }
  rafraichir(depense.vehicule_id);
  redirect(`/depenses/${data.id}?ajout=1`);
}

export async function modifierDepense(id: string, _: EtatAction, donnees: FormData): Promise<EtatAction> {
  if (!UUID.test(id)) return { erreur: "Dépense introuvable." };
  const v = validerDepense(donnees, aujourdhuiBenin(), OUTILS);
  if (!v.ok) return { erreur: v.erreur };
  const supabase = await creerClientServeur();
  const { data: avant } = await supabase
    .from("depenses")
    .select("justificatif_chemin")
    .eq("id", id)
    .maybeSingle<{ justificatif_chemin: string | null }>();
  if (!avant) return { erreur: "Dépense introuvable." };

  const envoi = await televerserPhoto(supabase, "recu", donnees.get("justificatif"));
  if (envoi && "erreur" in envoi) return { erreur: envoi.erreur };

  const { cle_client: _cle, ...champs } = v.depense;
  const maj = envoi ? { ...champs, justificatif_chemin: envoi.chemin } : champs;
  const { error, count } = await supabase.from("depenses").update(maj, { count: "exact" }).eq("id", id);
  if (error || !count) {
    await supprimerPhoto(supabase, envoi?.chemin);
    return { erreur: error ? messageErreur(error) : "Cette dépense vient d'une échéance payée : elle ne se modifie pas ici." };
  }
  if (envoi) await supprimerPhoto(supabase, avant.justificatif_chemin);
  rafraichir(champs.vehicule_id);
  redirect(`/depenses/${id}`);
}

export async function supprimerDepense(id: string, vehiculeId: string, _: EtatAction): Promise<EtatAction> {
  if (!UUID.test(id) || !UUID.test(vehiculeId)) return { erreur: "Dépense introuvable." };
  const supabase = await creerClientServeur();
  const { data, error } = await supabase.from("depenses").delete().eq("id", id).select("justificatif_chemin");
  if (error) return { erreur: messageErreur(error) };
  if (!data?.length) return { erreur: "Cette dépense vient d'une échéance payée : elle reste dans l'historique." };
  await supprimerPhoto(supabase, data[0].justificatif_chemin);
  rafraichir(vehiculeId);
  redirect("/depenses");
}
