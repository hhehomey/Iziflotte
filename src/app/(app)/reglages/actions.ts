"use server";

import { revalidatePath } from "next/cache";
import { creerClientServeur } from "@/lib/supabase/server";
import { lireDelais } from "@/lib/reglages";

export type EtatReglages = { erreur?: string; message?: string };

export async function enregistrerReglages(_: EtatReglages, donnees: FormData): Promise<EtatReglages> {
  const alertesEmail = donnees.get("alertes_email") === "oui";
  const rapportMensuel = donnees.get("rapport_mensuel") === "oui";
  const delais = lireDelais(donnees.getAll("delais").map(String));
  if (alertesEmail && !delais) return { erreur: "Choisissez au moins un moment pour être prévenu." };

  const supabase = await creerClientServeur();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { erreur: "Votre session a expiré. Reconnectez-vous." };

  const { error } = await supabase
    .from("comptes")
    .update({ alertes_email: alertesEmail, rapport_mensuel: rapportMensuel, ...(delais ? { delais_alerte: delais } : {}) })
    .eq("id", user.id);
  if (error) return { erreur: "L'enregistrement n'a pas abouti. Vérifiez votre connexion et réessayez." };
  revalidatePath("/reglages");
  return { message: alertesEmail ? "Réglages enregistrés." : "Réglages enregistrés : vous ne recevrez plus d'e-mails d'alerte." };
}
