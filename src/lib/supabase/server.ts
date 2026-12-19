import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Client serveur agissant au nom de l'utilisateur connecté (clé anon + session en cookie).
// Jamais de clé service_role ici : la RLS reste la seule barrière et doit suffire.
export async function creerClientServeur() {
  const magasinCookies = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return magasinCookies.getAll();
        },
        setAll(aEcrire) {
          try {
            aEcrire.forEach(({ name, value, options }) => magasinCookies.set(name, value, options));
          } catch {
            // Appel depuis un composant serveur : le middleware rafraîchit déjà la session.
          }
        },
      },
    },
  );
}
