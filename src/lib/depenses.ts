// Règles des dépenses : saisie, périodes, coût total et coût au kilomètre. Testées dans depenses.test.ts.
import { ajouterMois } from "./dates";

export const CATEGORIES = {
  carburant: "Carburant",
  entretien: "Entretien",
  reparation: "Réparation",
  assurance: "Assurance",
  taxes: "Taxes",
  autre: "Autre",
} as const;

export type Categorie = keyof typeof CATEGORIES;

export type SaisieDepense = {
  vehicule_id: string;
  date_depense: string;
  libelle: string;
  montant: number;
  categorie: Categorie;
  kilometrage: number | null;
  cle_client: string | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validerDepense(
  donnees: FormData,
  aujourdhui: string,
  outils: {
    lireMontant: (s: string) => number | null;
    lireKilometrage: (s: string) => number | null;
    estDate: (s: string) => boolean;
  },
): { ok: true; depense: SaisieDepense } | { ok: false; erreur: string } {
  const vehicule_id = String(donnees.get("vehicule_id") ?? "");
  if (!UUID.test(vehicule_id)) return { ok: false, erreur: "Choisissez le véhicule concerné." };

  const categorieTexte = String(donnees.get("categorie") ?? "");
  if (!(categorieTexte in CATEGORIES)) return { ok: false, erreur: "Choisissez le type de dépense." };
  const categorie = categorieTexte as Categorie;

  const montant = outils.lireMontant(String(donnees.get("montant") ?? ""));
  if (montant === null || montant <= 0) {
    return { ok: false, erreur: "Saisissez le montant en FCFA, sans centimes (par exemple 35 000)." };
  }

  const date_depense = String(donnees.get("date_depense") ?? "");
  if (!outils.estDate(date_depense)) return { ok: false, erreur: "Saisissez la date de la dépense." };
  if (date_depense > aujourdhui) return { ok: false, erreur: "La date ne peut pas être dans le futur." };

  const libelleSaisi = String(donnees.get("libelle") ?? "").trim().replace(/\s+/g, " ").slice(0, 120);
  const libelle = libelleSaisi || CATEGORIES[categorie];

  const kmTexte = String(donnees.get("kilometrage") ?? "").trim();
  const kilometrage = kmTexte ? outils.lireKilometrage(kmTexte) : null;
  if (kmTexte && kilometrage === null) return { ok: false, erreur: "Kilométrage invalide : un nombre entier de kilomètres." };

  const cle = String(donnees.get("cle_client") ?? "");
  const cle_client = UUID.test(cle) ? cle : null;

  return { ok: true, depense: { vehicule_id, date_depense, libelle, montant, categorie, kilometrage, cle_client } };
}

// Périodes proposées pour filtrer les dépenses. Bornes incluses (AAAA-MM-JJ). « tout » : pas de borne.
export const PERIODES = {
  mois: "Ce mois-ci",
  mois_precedent: "Le mois dernier",
  trois_mois: "Les 3 derniers mois",
  annee: "Cette année",
  annee_precedente: "L'an dernier",
  tout: "Depuis le début",
} as const;

export type Periode = keyof typeof PERIODES;

export function bornesPeriode(periode: Periode, aujourdhui: string): { debut: string | null; fin: string | null } {
  const debutMois = `${aujourdhui.slice(0, 7)}-01`;
  switch (periode) {
    case "mois":
      return { debut: debutMois, fin: aujourdhui };
    case "mois_precedent": {
      const debut = ajouterMois(debutMois, -1);
      const fin = new Date(Date.UTC(Number(debutMois.slice(0, 4)), Number(debutMois.slice(5, 7)) - 1, 0)).toISOString().slice(0, 10);
      return { debut, fin };
    }
    case "trois_mois":
      return { debut: ajouterMois(debutMois, -2), fin: aujourdhui };
    case "annee":
      return { debut: `${aujourdhui.slice(0, 4)}-01-01`, fin: aujourdhui };
    case "annee_precedente": {
      const an = Number(aujourdhui.slice(0, 4)) - 1;
      return { debut: `${an}-01-01`, fin: `${an}-12-31` };
    }
    case "tout":
      return { debut: null, fin: null };
  }
}

export function lirePeriode(texte: string | undefined): Periode {
  return texte && texte in PERIODES ? (texte as Periode) : "mois";
}

export function totalDepenses(depenses: { montant: number }[]): number {
  return depenses.reduce((somme, d) => somme + d.montant, 0);
}

// Coût moyen au kilomètre, arrondi au franc. Null si la distance parcourue n'est pas connue (moins de 2 relevés,
// ou distance nulle) : on n'affiche jamais un chiffre inventé.
export function coutParKm(total: number, kilometrages: number[]): number | null {
  if (kilometrages.length < 2) return null;
  const distance = Math.max(...kilometrages) - Math.min(...kilometrages);
  if (distance <= 0) return null;
  return Math.round(total / distance);
}
