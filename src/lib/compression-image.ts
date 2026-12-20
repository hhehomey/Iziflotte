// Compression d'une photo dans le navigateur, avant l'envoi (connexion lente, forfaits limités).
// Une photo de téléphone de 3 à 8 Mo devient une image JPEG d'environ 100 à 250 Ko.

export const COTE_MAX = 1280;
export const QUALITE = 0.78;

// Dimensions réduites en gardant les proportions ; jamais d'agrandissement.
export function dimensionsReduites(largeur: number, hauteur: number, coteMax = COTE_MAX) {
  const ratio = Math.min(1, coteMax / Math.max(largeur, hauteur));
  return { largeur: Math.round(largeur * ratio), hauteur: Math.round(hauteur * ratio) };
}

// Lit l'image : createImageBitmap si disponible (respecte l'orientation), sinon une balise <img> (anciens navigateurs).
async function lireImage(fichier: File): Promise<{ source: CanvasImageSource; largeur: number; hauteur: number; liberer: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const b = await createImageBitmap(fichier, { imageOrientation: "from-image" });
      return { source: b, largeur: b.width, hauteur: b.height, liberer: () => b.close() };
    } catch {
      // on passe à la méthode classique
    }
  }
  const url = URL.createObjectURL(fichier);
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  await img.decode();
  return { source: img, largeur: img.naturalWidth, hauteur: img.naturalHeight, liberer: () => URL.revokeObjectURL(url) };
}

export async function compresserPhoto(fichier: File, coteMax = COTE_MAX, qualite = QUALITE): Promise<File> {
  const image = await lireImage(fichier);
  const { largeur, hauteur } = dimensionsReduites(image.largeur, image.hauteur, coteMax);
  const canevas = document.createElement("canvas");
  canevas.width = largeur;
  canevas.height = hauteur;
  const contexte = canevas.getContext("2d");
  if (!contexte) throw new Error("compression_impossible");
  contexte.drawImage(image.source, 0, 0, largeur, hauteur);
  image.liberer();
  const blob = await new Promise<Blob | null>((ok) => canevas.toBlob(ok, "image/jpeg", qualite));
  if (!blob) throw new Error("compression_impossible");
  return new File([blob], "photo.jpg", { type: "image/jpeg" });
}
