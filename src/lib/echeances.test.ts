import { describe, expect, it } from "vitest";
import { ajouterJours, ajouterMois, aujourdhuiBenin, ecartJours, estDateValide } from "./dates";
import { prevoirTresorerie, statutEcheance, texteDelai } from "./echeances";

describe("dates", () => {
  it("donne la date du Bénin (UTC+1)", () => {
    expect(aujourdhuiBenin(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
    expect(aujourdhuiBenin(new Date("2026-12-31T22:30:00Z"))).toBe("2026-12-31");
  });
  it("calcule les écarts et ajouts de jours, y compris en année bissextile", () => {
    expect(ecartJours("2028-02-28", "2028-03-01")).toBe(2);
    expect(ajouterJours("2026-12-19", 30)).toBe("2027-01-18");
  });
  it("ajoute des mois comme Postgres (fin de mois)", () => {
    expect(ajouterMois("2027-01-31", 1)).toBe("2027-02-28");
    expect(ajouterMois("2028-01-31", 1)).toBe("2028-02-29");
    expect(ajouterMois("2027-01-31", 12)).toBe("2028-01-31");
    expect(ajouterMois("2026-11-15", 3)).toBe("2027-02-15");
  });
  it("valide les dates saisies", () => {
    expect(estDateValide("2027-02-28")).toBe(true);
    expect(estDateValide("2027-02-30")).toBe(false);
    expect(estDateValide("28/02/2027")).toBe(false);
  });
});

describe("statut d'une échéance", () => {
  const auj = "2026-12-19";
  it("en retard dès le lendemain de la date limite", () => {
    expect(statutEcheance("2026-12-18", auj)).toBe("en_retard");
  });
  it("à venir le jour même et jusqu'à 30 jours", () => {
    expect(statutEcheance("2026-12-19", auj)).toBe("a_venir");
    expect(statutEcheance("2027-01-18", auj)).toBe("a_venir");
  });
  it("à jour au-delà de 30 jours", () => {
    expect(statutEcheance("2027-01-19", auj)).toBe("a_jour");
  });
  it("texte du délai", () => {
    expect(texteDelai("2026-12-19", auj)).toBe("Aujourd'hui");
    expect(texteDelai("2026-12-20", auj)).toBe("Demain");
    expect(texteDelai("2026-12-31", auj)).toBe("Dans 12 jours");
    expect(texteDelai("2026-12-18", auj)).toBe("En retard d'un jour");
    expect(texteDelai("2026-12-10", auj)).toBe("En retard de 9 jours");
  });
});

describe("prévision de trésorerie", () => {
  const auj = "2026-12-19";
  const echeances = [
    { date_limite: "2026-12-01", montant_prevu: 50000 }, // retard
    { date_limite: "2026-12-10", montant_prevu: null }, // retard, montant inconnu
    { date_limite: "2026-12-19", montant_prevu: 150000 }, // aujourd'hui : 30 j
    { date_limite: "2027-01-18", montant_prevu: 25000 }, // 30e jour : 30 j
    { date_limite: "2027-01-19", montant_prevu: 10000 }, // 31e jour : 60 j
    { date_limite: "2027-02-10", montant_prevu: null }, // 60 j, inconnu
    { date_limite: "2027-03-19", montant_prevu: 7000 }, // 90e jour
    { date_limite: "2027-03-20", montant_prevu: 999999 }, // au-delà
  ];

  it("compte les retards à part, avec les montants inconnus signalés", () => {
    expect(prevoirTresorerie(echeances, auj).retard).toEqual({ total: 50000, nombre: 2, montantsInconnus: 1 });
  });

  it("cumule par horizon, bornes incluses, sans compter les montants inconnus pour zéro en silence", () => {
    expect(prevoirTresorerie(echeances, auj).horizons).toEqual([
      { jours: 30, total: 175000, nombre: 2, montantsInconnus: 0 },
      { jours: 60, total: 185000, nombre: 4, montantsInconnus: 1 },
      { jours: 90, total: 192000, nombre: 5, montantsInconnus: 1 },
    ]);
  });

  it("donne zéro sans échéance", () => {
    expect(prevoirTresorerie([], auj).horizons[0]).toEqual({ jours: 30, total: 0, nombre: 0, montantsInconnus: 0 });
  });
});

import { validerEcheance } from "./echeances";
import { lireMontantSaisi } from "./argent";

describe("validerEcheance", () => {
  const types = [
    { code: "assurance", libelle: "Assurance", periodicite_mois: 12, aide: null },
    { code: "autre", libelle: "Autre échéance", periodicite_mois: null, aide: null },
  ];
  const vehicule = "11111111-1111-4111-8111-111111111111";
  const f = (c: Record<string, string>) => {
    const d = new FormData();
    Object.entries(c).forEach(([k, v]) => d.set(k, v));
    return d;
  };
  const valider = (c: Record<string, string>) => validerEcheance(f(c), types, lireMontantSaisi, estDateValide);

  it("prend le libellé du type par défaut et lit le montant", () => {
    expect(valider({ vehicule_id: vehicule, type_code: "assurance", date_limite: "2027-01-31", montant_prevu: "150 000", periodicite_mois: "12" })).toEqual({
      ok: true,
      echeance: { vehicule_id: vehicule, type_code: "assurance", libelle: "Assurance", date_limite: "2027-01-31", montant_prevu: 150000, reference: null, periodicite_mois: 12, km_limite: null, intervalle_km: null },
    });
  });
  it("accepte un montant vide (montant inconnu) et aucune fréquence", () => {
    const r = valider({ vehicule_id: vehicule, type_code: "assurance", date_limite: "2027-01-31", montant_prevu: "", periodicite_mois: "" });
    expect(r.ok && r.echeance.montant_prevu).toBeNull();
    expect(r.ok && r.echeance.periodicite_mois).toBeNull();
  });
  it("lit le rappel au kilométrage et refuse des valeurs absurdes", () => {
    const r = valider({ vehicule_id: vehicule, type_code: "assurance", date_limite: "2027-01-31", km_limite: "130 000", intervalle_km: "5 000 km" });
    expect(r.ok && [r.echeance.km_limite, r.echeance.intervalle_km]).toEqual([130000, 5000]);
    expect(valider({ vehicule_id: vehicule, type_code: "assurance", date_limite: "2027-01-31", km_limite: "abc" }).ok).toBe(false);
    expect(valider({ vehicule_id: vehicule, type_code: "assurance", date_limite: "2027-01-31", intervalle_km: "50" }).ok).toBe(false);
  });
  it("exige un libellé pour « Autre »", () => {
    expect(valider({ vehicule_id: vehicule, type_code: "autre", date_limite: "2027-01-31" }).ok).toBe(false);
    expect(valider({ vehicule_id: vehicule, type_code: "autre", libelle: "Carte de transport", date_limite: "2027-01-31" }).ok).toBe(true);
  });
  it("refuse véhicule, type, date ou montant invalides", () => {
    expect(valider({ vehicule_id: "x", type_code: "assurance", date_limite: "2027-01-31" }).ok).toBe(false);
    expect(valider({ vehicule_id: vehicule, type_code: "inconnu", date_limite: "2027-01-31" }).ok).toBe(false);
    expect(valider({ vehicule_id: vehicule, type_code: "assurance", date_limite: "31/01/2027" }).ok).toBe(false);
    expect(valider({ vehicule_id: vehicule, type_code: "assurance", date_limite: "2027-01-31", montant_prevu: "12,5" }).ok).toBe(false);
    expect(valider({ vehicule_id: vehicule, type_code: "assurance", date_limite: "2027-01-31", periodicite_mois: "500" }).ok).toBe(false);
  });
});
