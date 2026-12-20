// Calculs du tableau de bord. Testé dans tableau-de-bord.test.ts.
import { prevoirTresorerie, type EcheancePrevision, type Prevision } from "./echeances";
import type { StatutEcheance } from "./echeances";

// Prévision de trésorerie par véhicule (mêmes règles que la prévision globale), véhicules sans échéance exclus,
// triés par montant en retard puis à 90 jours.
export function prevoirParVehicule<E extends EcheancePrevision & { vehicule_id: string }>(
  echeances: E[],
  vehicules: { id: string; nom: string; immatriculation: string }[],
  aujourdhui: string,
): { vehicule: { id: string; nom: string; immatriculation: string }; prevision: Prevision }[] {
  return vehicules
    .map((v) => ({ vehicule: v, prevision: prevoirTresorerie(echeances.filter((e) => e.vehicule_id === v.id), aujourdhui) }))
    .filter(({ prevision: p }) => p.retard.nombre > 0 || p.horizons.some((h) => h.nombre > 0))
    .sort((a, b) => b.prevision.retard.total - a.prevision.retard.total || dernier(b.prevision) - dernier(a.prevision));
}

function dernier(p: Prevision): number {
  return p.horizons[p.horizons.length - 1]?.total ?? 0;
}

// Véhicules qui demandent l'attention du gestionnaire, avec la raison écrite en toutes lettres.
export function vehiculesASurveiller(
  vehicules: { id: string; nom: string; immatriculation: string; statut: string }[],
  statuts: { vehicule_id: string; statut: StatutEcheance }[],
): { id: string; nom: string; immatriculation: string; raisons: string[]; gravite: number }[] {
  const resultat = [];
  for (const v of vehicules) {
    const raisons: string[] = [];
    let gravite = 0;
    const retards = statuts.filter((s) => s.vehicule_id === v.id && s.statut === "en_retard").length;
    const proches = statuts.filter((s) => s.vehicule_id === v.id && s.statut === "a_venir").length;
    if (v.statut === "en_panne") {
      raisons.push("En panne");
      gravite += 2;
    }
    if (retards) {
      raisons.push(`${retards} échéance${retards > 1 ? "s" : ""} en retard`);
      gravite += 3;
    }
    if (proches) {
      raisons.push(`${proches} échéance${proches > 1 ? "s" : ""} à venir`);
      gravite += 1;
    }
    if (raisons.length) resultat.push({ id: v.id, nom: v.nom, immatriculation: v.immatriculation, raisons, gravite });
  }
  return resultat.sort((a, b) => b.gravite - a.gravite || a.nom.localeCompare(b.nom, "fr"));
}

// Coût du mois : total, nombre et répartition par véhicule (montants entiers en FCFA).
export function coutDuMois(depenses: { vehicule_id: string; montant: number }[]): { total: number; nombre: number; parVehicule: Map<string, number> } {
  const parVehicule = new Map<string, number>();
  let total = 0;
  for (const d of depenses) {
    if (!Number.isSafeInteger(d.montant)) throw new Error("montant_invalide");
    total += d.montant;
    parVehicule.set(d.vehicule_id, (parVehicule.get(d.vehicule_id) ?? 0) + d.montant);
  }
  return { total, nombre: depenses.length, parVehicule };
}
