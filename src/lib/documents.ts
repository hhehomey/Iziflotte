// Coffre de documents : catégories, types acceptés, validation et chemins. Testé dans documents.test.ts.

export const CATEGORIES_DOCUMENT = [
  { code: "carte_grise", libelle: "Carte grise" },
  { code: "assurance", libelle: "Assurance" },
  { code: "visite_technique", libelle: "Visite technique" },
  { code: "recu_taxe", libelle: "Reçus de taxes" },
  { code: "facture_entretien", libelle: "Factures d'entretien" },
  { code: "autre", libelle: "Autres" },
] as const;

export type CategorieDocument = (typeof CATEGORIES_DOCUMENT)[number]["code"];

export const TAILLE_MAX = 50 * 1024 * 1024; // 50 Mo

export const TYPES_ACCEPTES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heic",
};

export function libelleCategorie(code: string): string {
  return CATEGORIES_DOCUMENT.find((c) => c.code === code)?.libelle ?? "Autres";
}

export function estCategorie(code: string): code is CategorieDocument {
  return CATEGORIES_DOCUMENT.some((c) => c.code === code);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function estUuid(texte: string): boolean {
  return UUID.test(texte);
}

// Chemin du fichier : <utilisateur>/<véhicule>/<identifiant>.<extension>. Jamais construit à partir d'un nom saisi.
export function cheminDocument(utilisateur: string, vehicule: string, fichier: string, typeMime: string): string | null {
  const ext = TYPES_ACCEPTES[typeMime];
  if (!ext || !estUuid(utilisateur) || !estUuid(vehicule) || !estUuid(fichier)) return null;
  return `${utilisateur}/${vehicule}/${fichier}.${ext}`;
}

// Vérifie un fichier choisi avant l'envoi ; renvoie un message clair en cas de refus.
export function verifierFichier(f: { type: string; size: number; name: string }): string | null {
  const type = typeFichier(f);
  if (!type) return "Ce type de fichier n'est pas accepté : choisissez un PDF ou une photo.";
  if (f.size <= 0) return "Ce fichier est vide.";
  if (f.size > TAILLE_MAX) return `Ce fichier pèse ${formaterTaille(f.size)} : 50 Mo maximum.`;
  return null;
}

// Certains téléphones n'indiquent pas le type : on se rabat sur l'extension du nom.
export function typeFichier(f: { type: string; name: string }): string | null {
  if (TYPES_ACCEPTES[f.type]) return f.type;
  const ext = f.name.toLowerCase().split(".").pop() ?? "";
  const parExtension: Record<string, string> = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic", heif: "image/heif" };
  return parExtension[ext] ?? null;
}

export function formaterTaille(octets: number): string {
  if (octets < 1024 * 1024) return `${Math.max(1, Math.round(octets / 1024))} Ko`;
  return `${(octets / (1024 * 1024)).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`;
}

export function validerTitre(texte: string): string | null {
  const t = texte.trim().replace(/\s+/g, " ");
  return t.length >= 1 && t.length <= 120 ? t : null;
}

// Catégorie proposée quand on joint un document à une échéance.
export function categoriePourEcheance(typeCode: string): CategorieDocument {
  const correspondance: Record<string, CategorieDocument> = {
    assurance: "assurance",
    tvm: "recu_taxe",
    taxe: "recu_taxe",
    visite_technique: "visite_technique",
    vidange: "facture_entretien",
    entretien: "facture_entretien",
  };
  return correspondance[typeCode] ?? "autre";
}
