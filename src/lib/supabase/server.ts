import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { configSupabase } from "./config";

// Client serveur agissant au nom de l'utilisateur connecté (clé anon + session en cookie).
// Jamais de clé service_role ici : la RLS reste la seule barrière et doit suffire.
export async function creerClientServeur() {
  const config = configSupabase();
  if (!config.ok) throw new Error(config.probleme);
  const magasinCookies = await cookies();
  return createServerClient(
    config.url,
    config.cle,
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
