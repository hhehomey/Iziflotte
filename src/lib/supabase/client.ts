import { createBrowserClient } from "@supabase/ssr";

// Client navigateur : clé publique (anon) uniquement. Les données sont protégées par la RLS.
export function creerClientNavigateur() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
