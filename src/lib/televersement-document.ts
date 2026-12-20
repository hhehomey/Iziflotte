// Envoi d'un document vers le stockage privé « documents » avec reprise après coupure (protocole TUS).
// Le fichier part directement du téléphone vers Supabase avec la session de l'utilisateur : les règles
// du stockage (dossier <id utilisateur>/…) s'appliquent. Si la connexion tombe, l'envoi reprend là où il
// s'était arrêté (morceaux de 6 Mo, exigés par Supabase) ; il reprend aussi après rechargement de la page
// si le même fichier est choisi à nouveau pour le même véhicule (on réutilise alors le chemin du premier essai).
// Renvoie le chemin réellement utilisé.
import { Upload } from "tus-js-client";
import { creerClientNavigateur } from "./supabase/client";
import { configSupabase } from "./supabase/config";

// Adresse de stockage directe recommandée par Supabase pour les gros fichiers.
export function adresseTus(urlSupabase: string): string {
  const u = new URL(urlSupabase);
  if (u.hostname.endsWith(".supabase.co") && !u.hostname.includes(".storage.")) {
    u.hostname = u.hostname.replace(/\.supabase\.co$/, ".storage.supabase.co");
  }
  return `${u.origin}/storage/v1/upload/resumable`;
}

export type Suivi = { pourcentage: number; enAttenteReseau: boolean };

export async function televerserDocument(
  fichier: File,
  cheminPropose: string,
  typeMime: string,
  suivre: (s: Suivi) => void,
  signal: AbortSignal,
): Promise<string> {
  const dossier = cheminPropose.slice(0, cheminPropose.lastIndexOf("/") + 1);
  const extension = cheminPropose.slice(cheminPropose.lastIndexOf("."));
  let chemin = cheminPropose;
  const config = configSupabase();
  if (!config.ok) throw new Error(config.probleme);
  const supabase = creerClientNavigateur();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw new Error("session_expiree");

  return new Promise<string>((resolve, reject) => {
    const envoi = new Upload(fichier, {
      endpoint: adresseTus(config.url),
      // Réessais espacés jusqu'à ~10 minutes : réseau mobile instable.
      retryDelays: [0, 2000, 5000, 10000, 20000, 30000, 60000, 60000, 60000, 60000, 60000, 60000, 60000, 60000],
      headers: { authorization: `Bearer ${session.access_token}`, apikey: config.cle, "x-upsert": "false" },
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      chunkSize: 6 * 1024 * 1024,
      metadata: { bucketName: "documents", objectName: chemin, contentType: typeMime, cacheControl: "3600" },
      onProgress(envoye, total) {
        suivre({ pourcentage: total ? Math.floor((envoye / total) * 100) : 0, enAttenteReseau: false });
      },
      onShouldRetry(erreur) {
        const statut = (erreur as { originalResponse?: { getStatus(): number } }).originalResponse?.getStatus() ?? 0;
        // Refus définitif (droits, taille, type) : inutile de réessayer.
        if (statut === 400 || statut === 401 || statut === 403 || statut === 409 || statut === 413) return false;
        suivre({ pourcentage: -1, enAttenteReseau: true });
        return true;
      },
      onError(erreur) {
        const statut = (erreur as { originalResponse?: { getStatus(): number } }).originalResponse?.getStatus() ?? 0;
        reject(new Error(statut === 413 ? "trop_lourd" : statut === 401 || statut === 403 ? "refuse" : "reseau"));
      },
      onSuccess() {
        resolve(chemin);
      },
    });

    signal.addEventListener("abort", () => {
      void envoi.abort(true);
      reject(new Error("annule"));
    });

    envoi
      .findPreviousUploads()
      .then((precedents) => {
        const meme = precedents.find((p) => {
          const nom = p.metadata?.objectName ?? "";
          return nom.startsWith(dossier) && nom.endsWith(extension) && p.metadata?.contentType === typeMime;
        });
        if (meme?.metadata?.objectName) {
          chemin = meme.metadata.objectName;
          envoi.options.metadata = { ...envoi.options.metadata, objectName: chemin };
          envoi.resumeFromPreviousUpload(meme);
        }
        envoi.start();
      })
      .catch(() => envoi.start());
  });
}
