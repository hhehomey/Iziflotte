// Logique des échéances : statut, délais, prévision de trésorerie. Testée dans echeances.test.ts.
import { ajouterJours, ecartJours } from "./dates";

export type StatutEcheance = "en_retard" | "a_venir" | "a_jour";

export const LIBELLES_STATUT: Record<StatutEcheance, string> = {
  en_retard: "En retard",
  a_venir: "À venir",
  a_jour: "À jour",
};

// Fenêtre d'alerte par défaut (le plus grand délai d'alerte : 30 jours).
export const FENETRE_ALERTE_JOURS = 30;

export function statutEcheance(dateLimite: string, aujourdhui: string, fenetre = FENETRE_ALERTE_JOURS): StatutEcheance {
  const reste = ecartJours(aujourdhui, dateLimite);
  if (reste < 0) return "en_retard";
  if (reste <= fenetre) return "a_venir";
  return "a_jour";
}

// « Aujourd'hui », « Demain », « Dans 12 jours », « En retard de 3 jours ».
export function texteDelai(dateLimite: string, aujourdhui: string): string {
  const reste = ecartJours(aujourdhui, dateLimite);
  if (reste === 0) return "Aujourd'hui";
  if (reste === 1) return "Demain";
  if (reste > 1) return `Dans ${reste} jours`;
  if (reste === -1) return "En retard d'un jour";
  return `En retard de ${-reste} jours`;
}

export type EcheancePrevision = { date_limite: string; montant_prevu: number | null };

export type Prevision = {
  horizons: { jours: number; total: number; nombre: number; montantsInconnus: number }[];
  retard: { total: number; nombre: number; montantsInconnus: number };
};

// Somme des montants prévus des échéances ouvertes, par horizon (30, 60, 90 jours à partir d'aujourd'hui inclus).
// Les échéances en retard sont comptées à part. Un montant absent n'est jamais compté pour zéro en silence :
// il est signalé dans « montantsInconnus ».
export function prevoirTresorerie(
  echeances: EcheancePrevision[],
  aujourdhui: string,
  horizons: number[] = [30, 60, 90],
): Prevision {
  const retard = { total: 0, nombre: 0, montantsInconnus: 0 };
  for (const e of echeances) {
    if (e.date_limite < aujourdhui) {
      retard.nombre++;
      if (e.montant_prevu === null) retard.montantsInconnus++;
      else retard.total += e.montant_prevu;
    }
  }
  return {
    retard,
    horizons: horizons.map((jours) => {
      const fin = ajouterJours(aujourdhui, jours);
      let total = 0;
      let nombre = 0;
      let montantsInconnus = 0;
      for (const e of echeances) {
        if (e.date_limite >= aujourdhui && e.date_limite <= fin) {
          nombre++;
          if (e.montant_prevu === null) montantsInconnus++;
          else total += e.montant_prevu;
        }
      }
      return { jours, total, nombre, montantsInconnus };
    }),
  };
}

export const PERIODICITES = [
  { mois: 1, libelle: "Tous les mois" },
  { mois: 3, libelle: "Tous les 3 mois" },
  { mois: 6, libelle: "Tous les 6 mois" },
  { mois: 12, libelle: "Tous les ans" },
  { mois: 24, libelle: "Tous les 2 ans" },
] as const;

export function libellePeriodicite(mois: number | null): string {
  if (!mois) return "Pas de renouvellement automatique";
  return PERIODICITES.find((p) => p.mois === mois)?.libelle ?? `Tous les ${mois} mois`;
}

export type TypeEcheance = {
  code: string;
  libelle: string;
  periodicite_mois: number | null;
  aide: string | null;
  intervalle_km?: number | null;
};

export type SaisieEcheance = {
  vehicule_id: string;
  type_code: string;
  libelle: string;
  date_limite: string;
  montant_prevu: number | null;
  reference: string | null;
  periodicite_mois: number | null;
  km_limite: number | null;
  intervalle_km: number | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validerEcheance(
  donnees: FormData,
  types: TypeEcheance[],
  lireMontant: (s: string) => number | null,
  estDate: (s: string) => boolean,
): { ok: true; echeance: SaisieEcheance } | { ok: false; erreur: string } {
  const vehicule_id = String(donnees.get("vehicule_id") ?? "");
  if (!UUID.test(vehicule_id)) return { ok: false, erreur: "Choisissez le véhicule concerné." };

  const type = types.find((t) => t.code === String(donnees.get("type_code") ?? ""));
  if (!type) return { ok: false, erreur: "Choisissez le type d'échéance." };

  const libelleSaisi = String(donnees.get("libelle") ?? "").trim().replace(/\s+/g, " ").slice(0, 80);
  const libelle = type.code === "autre" ? libelleSaisi : libelleSaisi || type.libelle;
  if (!libelle) return { ok: false, erreur: "Précisez de quelle échéance il s'agit (par exemple « Carte de transport »)." };

  const date_limite = String(donnees.get("date_limite") ?? "");
  if (!estDate(date_limite)) return { ok: false, erreur: "Saisissez la date limite." };

  const montantTexte = String(donnees.get("montant_prevu") ?? "").trim();
  const montant_prevu = montantTexte ? lireMontant(montantTexte) : null;
  if (montantTexte && montant_prevu === null) {
    return { ok: false, erreur: "Montant invalide : un nombre entier de FCFA, sans centimes (par exemple 150 000)." };
  }

  const periodiciteTexte = String(donnees.get("periodicite_mois") ?? "");
  const periodicite_mois = periodiciteTexte ? Number(periodiciteTexte) : null;
  if (periodicite_mois !== null && (!Number.isInteger(periodicite_mois) || periodicite_mois < 1 || periodicite_mois > 120)) {
    return { ok: false, erreur: "Fréquence de renouvellement invalide." };
  }

  const reference = String(donnees.get("reference") ?? "").trim().slice(0, 60) || null;

  // Rappel au kilométrage (vidange) : facultatif.
  const kmTexte = String(donnees.get("km_limite") ?? "").trim();
  const km_limite = kmTexte ? lireMontant(kmTexte.replace(/km$/i, "").trim()) : null;
  if (kmTexte && (km_limite === null || km_limite > 5_000_000)) {
    return { ok: false, erreur: "Kilométrage de la prochaine échéance invalide (par exemple 130 000)." };
  }
  const intervalleTexte = String(donnees.get("intervalle_km") ?? "").trim();
  const intervalle_km = intervalleTexte ? lireMontant(intervalleTexte.replace(/km$/i, "").trim()) : null;
  if (intervalleTexte && (intervalle_km === null || intervalle_km < 100 || intervalle_km > 200_000)) {
    return { ok: false, erreur: "Intervalle en kilomètres invalide (par exemple 5 000)." };
  }

  return {
    ok: true,
    echeance: { vehicule_id, type_code: type.code, libelle, date_limite, montant_prevu, reference, periodicite_mois, km_limite, intervalle_km },
  };
}
