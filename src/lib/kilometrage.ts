// Rappels au kilométrage : kilométrage actuel (relevé ou estimé), état d'une échéance au kilomètre,
// et date estimée à laquelle la limite sera atteinte. Testé dans kilometrage.test.ts.
import { ajouterJours, ecartJours } from "./dates";
import type { StatutEcheance } from "./echeances";

export type Releve = { kilometrage: number; releve_le: string };

// En dessous de ce reste, la vidange est « à venir ».
export const SEUIL_KM_A_VENIR = 500;
// Une estimation n'est proposée qu'avec des relevés couvrant au moins une semaine, sur les 6 derniers mois.
const FENETRE_JOURS = 180;
const DUREE_MIN_JOURS = 7;

// Kilomètres parcourus par jour en moyenne, d'après les relevés récents. Null si on ne peut pas l'estimer honnêtement.
export function moyenneJournaliere(releves: Releve[], aujourdhui: string): number | null {
  const recents = releves.filter((r) => ecartJours(r.releve_le, aujourdhui) <= FENETRE_JOURS && r.releve_le <= aujourdhui);
  if (recents.length < 2) return null;
  const tries = [...recents].sort((a, b) => (a.releve_le < b.releve_le ? -1 : a.releve_le > b.releve_le ? 1 : a.kilometrage - b.kilometrage));
  const premier = tries[0];
  const dernier = tries[tries.length - 1];
  const jours = ecartJours(premier.releve_le, dernier.releve_le);
  if (jours < DUREE_MIN_JOURS) return null;
  const distance = dernier.kilometrage - premier.kilometrage;
  if (distance <= 0) return null;
  return distance / jours;
}

export type KilometrageActuel = { kilometrage: number; estime: boolean; releveLe: string } | null;

// Dernier relevé ; s'il date de plus d'un jour et que l'usage moyen est connu, estimation à aujourd'hui.
export function kilometrageActuel(releves: Releve[], aujourdhui: string): KilometrageActuel {
  if (!releves.length) return null;
  const dernier = [...releves].sort((a, b) => (a.releve_le < b.releve_le ? 1 : a.releve_le > b.releve_le ? -1 : b.kilometrage - a.kilometrage))[0];
  const jours = ecartJours(dernier.releve_le, aujourdhui);
  const moyenne = moyenneJournaliere(releves, aujourdhui);
  if (jours >= 1 && moyenne !== null) {
    return { kilometrage: Math.round(dernier.kilometrage + moyenne * jours), estime: true, releveLe: dernier.releve_le };
  }
  return { kilometrage: dernier.kilometrage, estime: false, releveLe: dernier.releve_le };
}

export type EtatKilometrique = {
  statut: StatutEcheance;
  kmActuel: number;
  estime: boolean;
  reste: number;
  dateEstimee: string | null;
};

export function etatKilometrique(kmLimite: number, releves: Releve[], aujourdhui: string, seuil = SEUIL_KM_A_VENIR): EtatKilometrique | null {
  const actuel = kilometrageActuel(releves, aujourdhui);
  if (!actuel) return null;
  const reste = kmLimite - actuel.kilometrage;
  const statut: StatutEcheance = reste <= 0 ? "en_retard" : reste <= seuil ? "a_venir" : "a_jour";
  const moyenne = moyenneJournaliere(releves, aujourdhui);
  const dateEstimee = reste > 0 && moyenne ? ajouterJours(aujourdhui, Math.ceil(reste / moyenne)) : null;
  return { statut, kmActuel: actuel.kilometrage, estime: actuel.estime, reste, dateEstimee };
}

const GRAVITE: Record<StatutEcheance, number> = { a_jour: 0, a_venir: 1, en_retard: 2 };

// « Le premier des deux atteint » : on garde l'état le plus urgent entre la date et le kilométrage.
export function statutLePlusUrgent(a: StatutEcheance, b: StatutEcheance | null | undefined): StatutEcheance {
  if (!b) return a;
  return GRAVITE[b] > GRAVITE[a] ? b : a;
}

export function texteKilometrique(e: EtatKilometrique, formater: (km: number) => string): string {
  const prefixe = e.estime ? "environ " : "";
  if (e.reste <= 0) return `Dépassé de ${prefixe}${formater(-e.reste)}`;
  return `Encore ${prefixe}${formater(e.reste)}`;
}

// Regroupe les relevés par véhicule (pour calculer l'état de plusieurs échéances d'un coup).
export function relevesParVehicule(releves: (Releve & { vehicule_id: string })[]) {
  const m = new Map<string, Releve[]>();
  for (const r of releves) {
    const liste = m.get(r.vehicule_id) ?? [];
    liste.push({ kilometrage: r.kilometrage, releve_le: r.releve_le });
    m.set(r.vehicule_id, liste);
  }
  return m;
}
