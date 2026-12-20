import "server-only";
import { createClient } from "@supabase/supabase-js";
import { configSupabase } from "./config";

// Client « service » : contourne la RLS. Réservé aux tâches planifiées côté serveur (jamais importé
// par une page ni par un composant client : le paquet server-only fait échouer la compilation sinon).
// Chaque requête faite avec ce client DOIT filtrer explicitement par propriétaire.
export function creerClientService() {
  const config = configSupabase();
  const cle = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!config.ok) throw new Error(config.probleme);
  if (!cle) throw new Error("La variable SUPABASE_SERVICE_ROLE_KEY est absente.");
  return createClient(config.url, cle, { auth: { persistSession: false, autoRefreshToken: false } });
}
