import { createBrowserClient } from "@supabase/ssr";
import { configSupabase } from "./config";

// Client navigateur : clé publique (anon) uniquement. Les données sont protégées par la RLS.
export function creerClientNavigateur() {
  const config = configSupabase();
  if (!config.ok) throw new Error(config.probleme);
  return createBrowserClient(
    config.url,
    config.cle,
  );
}
