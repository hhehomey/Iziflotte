// Export CSV des dépenses pour Excel : point-virgule, UTF-8 avec BOM, fins de ligne CRLF.
// Montants en FCFA entiers, sans séparateur de milliers (Excel les lit comme des nombres).
// Testé dans export-csv.test.ts.
import { CATEGORIES, type Categorie } from "./depenses";

export const BOM = "\uFEFF";
export const ENTETES = ["Date", "Véhicule", "Immatriculation", "Catégorie", "Libellé", "Montant (FCFA)"];

export type LigneExport = {
  date_depense: string;
  libelle: string;
  montant: number;
  categorie: Categorie;
  vehicule: { nom: string; immatriculation: string } | null;
};

// Texte : neutralise les formules (=, +, -, @, tabulation, retour chariot en tête), puis met entre guillemets si besoin.
export function celluleTexte(valeur: string): string {
  let v = valeur.replace(/\r\n?/g, "\n");
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`;
  return /[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

// Date AAAA-MM-JJ → JJ/MM/AAAA (format lu comme une date par Excel en français).
export function celluleDate(iso: string): string {
  const [a, m, j] = iso.split("-");
  return `${j}/${m}/${a}`;
}

export function celluleMontant(montant: number): string {
  if (!Number.isSafeInteger(montant)) throw new Error("montant_invalide");
  return String(montant);
}

export function construireCsv(lignes: LigneExport[]): string {
  const corps = lignes.map((l) =>
    [
      celluleDate(l.date_depense),
      celluleTexte(l.vehicule?.nom ?? ""),
      celluleTexte(l.vehicule?.immatriculation ?? ""),
      celluleTexte(CATEGORIES[l.categorie] ?? l.categorie),
      celluleTexte(l.libelle),
      celluleMontant(l.montant),
    ].join(";"),
  );
  return BOM + [ENTETES.join(";"), ...corps].join("\r\n") + "\r\n";
}

export function nomFichierExport(debut: string | null, fin: string | null, aujourdhui: string): string {
  if (!debut) return `iziflotte-depenses-jusqu-au-${fin ?? aujourdhui}.csv`;
  return `iziflotte-depenses-${debut}-au-${fin ?? aujourdhui}.csv`;
}
