// Vérifie la configuration Supabase et donne un message clair si elle manque ou est mal saisie.
export function configSupabase():
  | { ok: true; url: string; cle: string }
  | { ok: false; probleme: string } {
  const urlBrute = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!urlBrute) return { ok: false, probleme: "La variable NEXT_PUBLIC_SUPABASE_URL est absente." };
  if (!cle) return { ok: false, probleme: "La variable NEXT_PUBLIC_SUPABASE_ANON_KEY est absente." };

  let url: URL;
  try {
    url = new URL(urlBrute);
  } catch {
    return { ok: false, probleme: "NEXT_PUBLIC_SUPABASE_URL n'est pas une adresse valide (attendu : https://xxxx.supabase.co)." };
  }
  if (url.protocol !== "https:" && url.hostname !== "localhost") {
    return { ok: false, probleme: "NEXT_PUBLIC_SUPABASE_URL doit commencer par https://." };
  }
  // On ne garde que l'origine : « https://xxxx.supabase.co/rest/v1/ » devient « https://xxxx.supabase.co ».
  return { ok: true, url: url.origin, cle };
}
