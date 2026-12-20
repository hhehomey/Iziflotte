"use server";

import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { configSupabase } from "@/lib/supabase/config";
import { creerClientService } from "@/lib/supabase/service";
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

// Suppression du compte : mot de passe redemandé, puis fichiers, données et compte de connexion effacés.
export async function supprimerMonCompte(_: EtatReglages, donnees: FormData): Promise<EtatReglages> {
  if (String(donnees.get("confirmation") ?? "").trim().toUpperCase() !== "SUPPRIMER") return { erreur: "Tapez SUPPRIMER pour confirmer." };
  const motDePasse = String(donnees.get("mot_de_passe") ?? "");
  const supabase = await creerClientServeur();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return { erreur: "Votre session a expiré. Reconnectez-vous." };

  const config = configSupabase();
  if (!config.ok) return { erreur: "Service indisponible. Réessayez plus tard." };
  const verification = createClient(config.url, config.cle, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: mauvaisMdp } = await verification.auth.signInWithPassword({ email: user.email, password: motDePasse });
  if (mauvaisMdp) return { erreur: "Mot de passe incorrect." };
  await verification.auth.signOut();

  // 1. Fichiers (dans le dossier de l'utilisateur uniquement).
  const photos = await supabase.storage.from("photos").list(user.id, { limit: 1000 });
  if (photos.data?.length) await supabase.storage.from("photos").remove(photos.data.map((f) => `${user.id}/${f.name}`));
  const dossiers = await supabase.storage.from("documents").list(user.id, { limit: 1000 });
  for (const d of dossiers.data ?? []) {
    const fichiers = await supabase.storage.from("documents").list(`${user.id}/${d.name}`, { limit: 1000 });
    if (fichiers.data?.length) await supabase.storage.from("documents").remove(fichiers.data.map((f) => `${user.id}/${d.name}/${f.name}`));
  }

  // 2. Données.
  const { error } = await supabase.rpc("supprimer_mes_donnees");
  if (error) return { erreur: "La suppression n'a pas abouti. Réessayez ou écrivez à contact@iziflotte.com." };

  // 3. Compte de connexion (clé service, côté serveur uniquement).
  try {
    const { error: e } = await creerClientService().auth.admin.deleteUser(user.id);
    if (e) throw e;
  } catch {
    return { erreur: "Vos données sont effacées, mais le compte n'a pas pu être fermé. Écrivez à contact@iziflotte.com." };
  }
  await supabase.auth.signOut();
  redirect("/connexion?lien=compte_supprime");
}
