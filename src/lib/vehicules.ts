// Règles de saisie des véhicules (partagées par les formulaires et les tests).
// La base revérifie tout : ces fonctions servent à donner des messages clairs avant l'envoi.

export const CARBURANTS = {
  essence: "Essence",
  diesel: "Diesel (gasoil)",
  hybride: "Hybride",
  electrique: "Électrique",
  gpl: "GPL",
  autre: "Autre",
} as const;

export const STATUTS = {
  en_service: "En service",
  en_panne: "En panne",
  vendu: "Vendu",
} as const;

export type Carburant = keyof typeof CARBURANTS;
export type Statut = keyof typeof STATUTS;

export type SaisieVehicule = {
  nom: string;
  immatriculation: string;
  marque: string | null;
  modele: string | null;
  annee: number | null;
  carburant: Carburant | null;
  statut: Statut;
};

// « ab-1234 rb » → « AB-1234 RB » : majuscules, espaces multiples réduits.
export function normaliserImmatriculation(saisie: string): string {
  return saisie.toUpperCase().replace(/\s+/g, " ").trim();
}

export function immatriculationValide(immat: string): boolean {
  return /^[A-Z0-9][A-Z0-9 -]{2,14}[A-Z0-9]$/.test(immat);
}

export function lireKilometrage(saisie: string): number | null {
  const nettoye = saisie.replace(/[\s\u00A0\u202F.]/g, "").replace(/km$/i, "");
  if (!/^\d{1,7}$/.test(nettoye)) return null;
  const km = Number(nettoye);
  return km <= 5_000_000 ? km : null;
}

function texteOuNull(v: FormDataEntryValue | null, max: number): string | null {
  const t = typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
  return t ? t.slice(0, max) : null;
}

export function validerVehicule(
  donnees: FormData,
  anneeEnCours = new Date().getFullYear(),
): { ok: true; vehicule: SaisieVehicule } | { ok: false; erreur: string } {
  const nom = texteOuNull(donnees.get("nom"), 60);
  if (!nom) return { ok: false, erreur: "Donnez un nom au véhicule (par exemple « Hilux livraison »)." };

  const immatriculation = normaliserImmatriculation(String(donnees.get("immatriculation") ?? ""));
  if (!immatriculationValide(immatriculation)) {
    return { ok: false, erreur: "Immatriculation invalide : lettres, chiffres, espaces ou tirets (par exemple AB 1234 RB)." };
  }

  const anneeTexte = String(donnees.get("annee") ?? "").trim();
  let annee: number | null = null;
  if (anneeTexte) {
    annee = Number(anneeTexte);
    if (!Number.isInteger(annee) || annee < 1950 || annee > anneeEnCours + 1) {
      return { ok: false, erreur: `Année invalide : entre 1950 et ${anneeEnCours + 1}.` };
    }
  }

  const carburantTexte = String(donnees.get("carburant") ?? "");
  const carburant = carburantTexte in CARBURANTS ? (carburantTexte as Carburant) : null;

  const statutTexte = String(donnees.get("statut") ?? "en_service");
  if (!(statutTexte in STATUTS)) return { ok: false, erreur: "Statut invalide." };

  return {
    ok: true,
    vehicule: {
      nom,
      immatriculation,
      marque: texteOuNull(donnees.get("marque"), 40),
      modele: texteOuNull(donnees.get("modele"), 40),
      annee,
      carburant,
      statut: statutTexte as Statut,
    },
  };
}

export function formaterKilometrage(km: number): string {
  return `${km.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u202F")}\u00A0km`;
}
