import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { creerClientServeur } from "@/lib/supabase/server";

// Lien reçu par e-mail (confirmation d'adresse ou mot de passe oublié).
// Les modèles d'e-mail Supabase doivent pointer ici avec token_hash et type (voir docs/MISE-EN-ROUTE.md).
const TYPES_ACCEPTES: EmailOtpType[] = ["signup", "email", "recovery", "email_change"];

export async function GET(requete: NextRequest) {
  const { searchParams } = requete.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  // Redirection uniquement vers une page de l'application (jamais vers un autre site).
  const suiteDemandee = searchParams.get("suite") ?? "/";
  const suite = suiteDemandee.startsWith("/") && !suiteDemandee.startsWith("//") ? suiteDemandee : "/";

  const destination = requete.nextUrl.clone();
  destination.search = "";

  // Lien au format standard de Supabase (après vérification, Supabase renvoie ici avec un « code »).
  const code = searchParams.get("code");
  if (code) {
    const supabase = await creerClientServeur();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      destination.pathname = suite;
      return NextResponse.redirect(destination);
    }
    // Ouvert sur un autre appareil que celui de l'inscription : l'adresse est quand même confirmée.
    destination.pathname = "/connexion";
    destination.searchParams.set("lien", suite === "/nouveau-mot-de-passe" ? "invalide" : "confirme");
    return NextResponse.redirect(destination);
  }

  if (tokenHash && type && TYPES_ACCEPTES.includes(type)) {
    const supabase = await creerClientServeur();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      destination.pathname = type === "recovery" ? "/nouveau-mot-de-passe" : suite;
      return NextResponse.redirect(destination);
    }
  }

  destination.pathname = "/connexion";
  destination.searchParams.set("lien", "invalide");
  return NextResponse.redirect(destination);
}
