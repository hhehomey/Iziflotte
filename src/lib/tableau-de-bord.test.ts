import { describe, expect, it } from "vitest";
import { coutDuMois, prevoirParVehicule, vehiculesASurveiller } from "./tableau-de-bord";

const auj = "2026-12-20";
const v1 = { id: "v1", nom: "Hilux", immatriculation: "AB 1234 RB" };
const v2 = { id: "v2", nom: "Corolla", immatriculation: "BC 5678 RB" };
const v3 = { id: "v3", nom: "Rav4", immatriculation: "CD 9012 RB" };

describe("prévision par véhicule", () => {
  const echeances = [
    { vehicule_id: "v1", date_limite: "2026-12-25", montant_prevu: 150000 }, // 5 jours
    { vehicule_id: "v1", date_limite: "2027-02-10", montant_prevu: null }, // 52 jours, montant inconnu
    { vehicule_id: "v2", date_limite: "2026-12-10", montant_prevu: 75000 }, // en retard
    { vehicule_id: "v2", date_limite: "2027-03-20", montant_prevu: 40000 }, // 90 jours pile
    { vehicule_id: "v3", date_limite: "2027-06-01", montant_prevu: 30000 }, // au-delà de 90 jours
  ];
  const r = prevoirParVehicule(echeances, [v1, v2, v3], auj);

  it("exclut les véhicules sans échéance dans 90 jours ni retard, retards d'abord", () => {
    expect(r.map((x) => x.vehicule.id)).toEqual(["v2", "v1"]);
  });
  it("retard à part, bornes incluses, montant inconnu jamais compté pour zéro", () => {
    expect(r[0].prevision.retard).toEqual({ total: 75000, nombre: 1, montantsInconnus: 0 });
    expect(r[0].prevision.horizons.map((h) => h.total)).toEqual([0, 0, 40000]);
    expect(r[1].prevision.horizons).toEqual([
      { jours: 30, total: 150000, nombre: 1, montantsInconnus: 0 },
      { jours: 60, total: 150000, nombre: 2, montantsInconnus: 1 },
      { jours: 90, total: 150000, nombre: 2, montantsInconnus: 1 },
    ]);
  });
  it("la somme des véhicules égale la prévision globale", () => {
    const somme = r.reduce((s, x) => s + x.prevision.horizons[2].total, 0);
    expect(somme).toBe(190000);
  });
});

describe("véhicules à surveiller", () => {
  it("panne, retards et échéances proches, les plus graves d'abord", () => {
    const r = vehiculesASurveiller(
      [{ ...v1, statut: "en_service" }, { ...v2, statut: "en_panne" }, { ...v3, statut: "en_service" }],
      [
        { vehicule_id: "v1", statut: "en_retard" },
        { vehicule_id: "v1", statut: "a_venir" },
        { vehicule_id: "v1", statut: "a_venir" },
        { vehicule_id: "v3", statut: "a_jour" },
      ],
    );
    expect(r.map((x) => [x.id, x.raisons])).toEqual([
      ["v1", ["1 échéance en retard", "2 échéances à venir"]],
      ["v2", ["En panne"]],
    ]);
  });
});

describe("coût du mois", () => {
  it("total et répartition en entiers", () => {
    const r = coutDuMois([
      { vehicule_id: "v1", montant: 25000 },
      { vehicule_id: "v2", montant: 12500 },
      { vehicule_id: "v1", montant: 5000 },
    ]);
    expect(r.total).toBe(42500);
    expect(r.nombre).toBe(3);
    expect(r.parVehicule.get("v1")).toBe(30000);
  });
  it("refuse un montant non entier", () => {
    expect(() => coutDuMois([{ vehicule_id: "v1", montant: 10.5 }])).toThrow();
  });
});
