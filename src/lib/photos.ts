import type { SupabaseClient } from "@supabase/supabase-js";

export const SEAU_PHOTOS = "photos";
const TAILLE_MAX = 2 * 1024 * 1024;
const TYPES_ACCEPTES = ["image/jpeg", "image/webp"];

// Liens temporaires (1 heure) vers des photos privées. Jamais de lien public.
export async function liensPhotos(supabase: SupabaseClient, chemins: (string | null | undefined)[]) {
  const liste = [...new Set(chemins.filter((c): c is string => Boolean(c)))];
  const liens = new Map<string, string>();
  if (!liste.length) return liens;
  const { data } = await supabase.storage.from(SEAU_PHOTOS).createSignedUrls(liste, 3600);
  for (const l of data ?? []) if (l.path && l.signedUrl) liens.set(l.path, l.signedUrl);
  return liens;
}

// Envoie une photo (déjà compressée dans le téléphone) dans le dossier privé de l'utilisateur connecté.
// Le chemin est construit ici, jamais à partir d'une saisie. Renvoie null s'il n'y a pas de photo.
export async function televerserPhoto(
  supabase: SupabaseClient,
  nomBase: string,
  photo: FormDataEntryValue | null,
): Promise<null | { chemin: string } | { erreur: string }> {
  if (!(photo instanceof File) || photo.size === 0) return null;
  if (!TYPES_ACCEPTES.includes(photo.type) || photo.size > TAILLE_MAX) {
    return { erreur: "La photo n'a pas été enregistrée (format ou taille non acceptés)." };
  }
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { erreur: "La photo n'a pas été enregistrée : reconnectez-vous." };
  const extension = photo.type === "image/webp" ? "webp" : "jpg";
  const chemin = `${data.user.id}/${nomBase}-${Date.now()}.${extension}`;
  const { error } = await supabase.storage.from(SEAU_PHOTOS).upload(chemin, photo, { contentType: photo.type, upsert: false });
  if (error) return { erreur: "La photo n'a pas pu être envoyée. Vérifiez votre connexion et réessayez." };
  return { chemin };
}

export async function supprimerPhoto(supabase: SupabaseClient, chemin: string | null | undefined) {
  if (chemin) await supabase.storage.from(SEAU_PHOTOS).remove([chemin]);
}

// Enregistre la photo (déjà compressée dans le téléphone) dans le dossier privé de l'utilisateur,
// la rattache au véhicule et supprime l'ancienne. Renvoie un message d'erreur, ou null si tout va bien.
export async function enregistrerPhotoVehicule(
  supabase: SupabaseClient,
  vehiculeId: string,
  photo: FormDataEntryValue | null,
  ancienChemin: string | null = null,
): Promise<string | null> {
  if (!(photo instanceof File) || photo.size === 0) return null;
  if (!TYPES_ACCEPTES.includes(photo.type) || photo.size > TAILLE_MAX) {
    return "La photo n'a pas été enregistrée (format ou taille non acceptés).";
  }
  const { data } = await supabase.auth.getUser();
  if (!data.user) return "La photo n'a pas été enregistrée : reconnectez-vous.";

  const extension = photo.type === "image/webp" ? "webp" : "jpg";
  const chemin = `${data.user.id}/${vehiculeId}-${Date.now()}.${extension}`;
  const { error: errEnvoi } = await supabase.storage
    .from(SEAU_PHOTOS)
    .upload(chemin, photo, { contentType: photo.type, upsert: false });
  if (errEnvoi) return "La photo n'a pas pu être envoyée. Vérifiez votre connexion et réessayez depuis la fiche du véhicule.";

  const { error: errLien } = await supabase.from("vehicules").update({ photo_chemin: chemin }).eq("id", vehiculeId);
  if (errLien) {
    await supabase.storage.from(SEAU_PHOTOS).remove([chemin]);
    return "La photo n'a pas pu être rattachée au véhicule.";
  }
  if (ancienChemin && ancienChemin !== chemin) await supabase.storage.from(SEAU_PHOTOS).remove([ancienChemin]);
  return null;
}
