"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { PostgrestError } from "@supabase/supabase-js";
import { lireMontantSaisi } from "@/lib/argent";
import { estDateValide } from "@/lib/dates";
import { validerEcheance, type TypeEcheance } from "@/lib/echeances";
import { creerClientServeur } from "@/lib/supabase/server";
import { lireKilometrage } from "@/lib/vehicules";

export type EtatAction = { erreur?: string; message?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function messageErreur(e: PostgrestError): string {
  const m = e.message ?? "";
  if (m.includes("echeance_deja_cloturee")) return "Cette échéance a déjà été payée ou renouvelée.";
  if (m.includes("echeance_introuvable")) return "Échéance introuvable.";
  if (m.includes("date_paiement_invalide")) return "La date de paiement ne peut pas être dans le futur.";
  if (m.includes("prochaine_date_invalide")) return "La prochaine date limite semble incorrecte. Vérifiez l'année.";
  if (m.includes("kilometrage_invalide")) return "Kilométrage invalide.";
  if (e.code === "23503" && m.includes("documents_echeance_meme_vehicule")) return "Un document est joint à cette échéance : détachez-le avant de changer de véhicule.";
  if (m.includes("montant_invalide") || e.code === "23514") return "Une des valeurs saisies n'est pas acceptée. Vérifiez le formulaire.";
  return "L'enregistrement n'a pas abouti. Vérifiez votre connexion et réessayez.";
}

async function typesDuCompte() {
  const supabase = await creerClientServeur();
  const { data: compte } = await supabase.from("comptes").select("pays").maybeSingle<{ pays: string }>();
  const { data } = await supabase
    .from("types_echeance")
    .select("code, libelle, periodicite_mois, aide, intervalle_km")
    .eq("pays", compte?.pays ?? "BJ")
    .order("ordre")
    .returns<TypeEcheance[]>();
  return { supabase, types: data ?? [] };
}

function rafraichir(vehiculeId?: string) {
  revalidatePath("/");
  revalidatePath("/echeances");
  if (vehiculeId) revalidatePath(`/vehicules/${vehiculeId}`);
}

export async function creerEcheance(_: EtatAction, donnees: FormData): Promise<EtatAction> {
  const { supabase, types } = await typesDuCompte();
  const v = validerEcheance(donnees, types, lireMontantSaisi, estDateValide);
  if (!v.ok) return { erreur: v.erreur };
  const { data, error } = await supabase.from("echeances").insert(v.echeance).select("id").single();
  if (error) return { erreur: messageErreur(error) };
  rafraichir(v.echeance.vehicule_id);
  redirect(`/vehicules/${v.echeance.vehicule_id}?ajout=${data.id}`);
}

export async function modifierEcheance(id: string, _: EtatAction, donnees: FormData): Promise<EtatAction> {
  if (!UUID.test(id)) return { erreur: "Échéance introuvable." };
  const { supabase, types } = await typesDuCompte();
  const v = validerEcheance(donnees, types, lireMontantSaisi, estDateValide);
  if (!v.ok) return { erreur: v.erreur };
  const { error, count } = await supabase.from("echeances").update(v.echeance, { count: "exact" }).eq("id", id);
  if (error) return { erreur: messageErreur(error) };
  if (!count) return { erreur: "Cette échéance ne peut plus être modifiée (elle est déjà payée)." };
  rafraichir(v.echeance.vehicule_id);
  redirect(`/echeances/${id}`);
}

export async function supprimerEcheance(id: string, vehiculeId: string, _: EtatAction): Promise<EtatAction> {
  if (!UUID.test(id) || !UUID.test(vehiculeId)) return { erreur: "Échéance introuvable." };
  const supabase = await creerClientServeur();
  const { error, count } = await supabase.from("echeances").delete({ count: "exact" }).eq("id", id);
  if (error) return { erreur: messageErreur(error) };
  if (!count) return { erreur: "Une échéance déjà payée reste dans l'historique et ne peut pas être supprimée." };
  rafraichir(vehiculeId);
  redirect(`/vehicules/${vehiculeId}`);
}

export async function renouvelerEcheance(id: string, vehiculeId: string, _: EtatAction, donnees: FormData): Promise<EtatAction> {
  if (!UUID.test(id) || !UUID.test(vehiculeId)) return { erreur: "Échéance introuvable." };

  const datePaiement = String(donnees.get("date_paiement") ?? "");
  if (!estDateValide(datePaiement)) return { erreur: "Saisissez la date du paiement." };

  const montantTexte = String(donnees.get("montant_paye") ?? "").trim();
  const montant = montantTexte ? lireMontantSaisi(montantTexte) : null;
  if (montantTexte && montant === null) return { erreur: "Montant invalide : un nombre entier de FCFA, sans centimes." };

  const kmTexte = String(donnees.get("kilometrage") ?? "").trim();
  const kilometrage = kmTexte ? lireKilometrage(kmTexte) : null;
  if (kmTexte && kilometrage === null) return { erreur: "Kilométrage invalide : un nombre entier de kilomètres." };

  const sansSuite = donnees.get("sans_suite") === "oui";
  const prochaine = String(donnees.get("prochaine_date") ?? "");
  if (!sansSuite && prochaine && !estDateValide(prochaine)) return { erreur: "Prochaine date limite invalide." };

  const supabase = await creerClientServeur();
  const { error } = await supabase.rpc("renouveler_echeance", {
    p_echeance: id,
    p_date_paiement: datePaiement,
    p_montant_paye: montant,
    p_prochaine_date: sansSuite || !prochaine ? null : prochaine,
    p_sans_suite: sansSuite,
    p_kilometrage: kilometrage,
  });
  if (error) return { erreur: messageErreur(error) };
  rafraichir(vehiculeId);
  redirect(`/vehicules/${vehiculeId}?renouvele=1`);
}
