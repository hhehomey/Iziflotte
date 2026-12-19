"use server";

import { redirect } from "next/navigation";
import { creerClientServeur } from "@/lib/supabase/server";

export type EtatFormulaire = { erreur?: string; message?: string };

// L'adresse du site vient de la configuration, jamais de l'en-tête Host (évite les liens piégés dans les e-mails).
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const MDP_MIN = 8;

function texte(donnees: FormData, nom: string): string {
  const v = donnees.get(nom);
  return typeof v === "string" ? v.trim() : "";
}

export async function seConnecter(_: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  const email = texte(donnees, "email");
  const motDePasse = String(donnees.get("mot_de_passe") ?? "");
  if (!email || !motDePasse) return { erreur: "Saisissez votre e-mail et votre mot de passe." };

  const supabase = await creerClientServeur();
  const { error } = await supabase.auth.signInWithPassword({ email, password: motDePasse });
  if (error) {
    if (error.code === "email_not_confirmed") {
      return { erreur: "Votre adresse e-mail n'est pas encore confirmée. Ouvrez le lien reçu par e-mail." };
    }
    return { erreur: "E-mail ou mot de passe incorrect." };
  }
  redirect("/");
}

export async function sInscrire(_: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  const email = texte(donnees, "email");
  const motDePasse = String(donnees.get("mot_de_passe") ?? "");
  const confirmation = String(donnees.get("confirmation") ?? "");
  if (!email) return { erreur: "Saisissez votre adresse e-mail." };
  if (motDePasse.length < MDP_MIN) return { erreur: `Le mot de passe doit faire au moins ${MDP_MIN} caractères.` };
  if (motDePasse !== confirmation) return { erreur: "Les deux mots de passe ne sont pas identiques." };

  const supabase = await creerClientServeur();
  const { error } = await supabase.auth.signUp({
    email,
    password: motDePasse,
    options: { emailRedirectTo: `${SITE}/auth/confirmer` },
  });
  if (error) {
    if (error.code === "weak_password") return { erreur: "Mot de passe trop simple. Choisissez-en un plus long." };
    if (error.code === "over_email_send_rate_limit") {
      return { erreur: "Trop de demandes. Réessayez dans quelques minutes." };
    }
    return { erreur: "L'inscription n'a pas abouti. Vérifiez l'adresse e-mail et réessayez." };
  }
  return {
    message: "Compte créé. Ouvrez l'e-mail que nous venons d'envoyer et cliquez sur le lien pour confirmer votre adresse.",
  };
}

export async function demanderNouveauMotDePasse(_: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  const email = texte(donnees, "email");
  if (!email) return { erreur: "Saisissez votre adresse e-mail." };
  const supabase = await creerClientServeur();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${SITE}/auth/confirmer?suite=/nouveau-mot-de-passe`,
  });
  // Même réponse que l'adresse existe ou non : on ne révèle pas qui a un compte.
  return { message: "Si un compte existe avec cette adresse, vous allez recevoir un e-mail avec un lien." };
}

export async function changerMotDePasse(_: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  const motDePasse = String(donnees.get("mot_de_passe") ?? "");
  const confirmation = String(donnees.get("confirmation") ?? "");
  if (motDePasse.length < MDP_MIN) return { erreur: `Le mot de passe doit faire au moins ${MDP_MIN} caractères.` };
  if (motDePasse !== confirmation) return { erreur: "Les deux mots de passe ne sont pas identiques." };

  const supabase = await creerClientServeur();
  const { error } = await supabase.auth.updateUser({ password: motDePasse });
  if (error) return { erreur: "Le lien a expiré. Refaites une demande de mot de passe oublié." };
  redirect("/");
}

export async function seDeconnecter() {
  const supabase = await creerClientServeur();
  await supabase.auth.signOut();
  redirect("/connexion");
}
