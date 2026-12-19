import { describe, expect, it } from "vitest";
import { lireMontantSaisi } from "./argent";
import { estDateValide } from "./dates";
import { bornesPeriode, coutParKm, totalDepenses, validerDepense } from "./depenses";
import { lireKilometrage } from "./vehicules";

const outils = { lireMontant: lireMontantSaisi, lireKilometrage, estDate: estDateValide };
const vehicule = "11111111-1111-4111-8111-111111111111";
const f = (c: Record<string, string>) => {
  const d = new FormData();
  Object.entries(c).forEach(([k, v]) => d.set(k, v));
  return d;
};

describe("validerDepense", () => {
  it("accepte une dépense complète et prend la catégorie comme libellé par défaut", () => {
    expect(validerDepense(f({ vehicule_id: vehicule, categorie: "carburant", montant: "35 000", date_depense: "2026-12-15", kilometrage: "125 400" }), "2026-12-19", outils)).toEqual({
      ok: true,
      depense: { vehicule_id: vehicule, date_depense: "2026-12-15", libelle: "Carburant", montant: 35000, categorie: "carburant", kilometrage: 125400, cle_client: null },
    });
  });
  it("refuse montant nul ou à virgule, date future, catégorie inconnue", () => {
    const base = { vehicule_id: vehicule, categorie: "carburant", montant: "35000", date_depense: "2026-12-15" };
    expect(validerDepense(f({ ...base, montant: "0" }), "2026-12-19", outils).ok).toBe(false);
    expect(validerDepense(f({ ...base, montant: "12,5" }), "2026-12-19", outils).ok).toBe(false);
    expect(validerDepense(f({ ...base, date_depense: "2026-12-20" }), "2026-12-19", outils).ok).toBe(false);
    expect(validerDepense(f({ ...base, categorie: "loisirs" }), "2026-12-19", outils).ok).toBe(false);
  });
  it("garde une clé client valide, ignore une clé invalide", () => {
    const base = { vehicule_id: vehicule, categorie: "autre", montant: "1000", date_depense: "2026-12-15" };
    const cle = "22222222-2222-4222-8222-222222222222";
    const r1 = validerDepense(f({ ...base, cle_client: cle }), "2026-12-19", outils);
    expect(r1.ok && r1.depense.cle_client).toBe(cle);
    const r2 = validerDepense(f({ ...base, cle_client: "x" }), "2026-12-19", outils);
    expect(r2.ok && r2.depense.cle_client).toBeNull();
  });
});

describe("périodes", () => {
  it("calcule les bornes, y compris en janvier et en fin de février", () => {
    expect(bornesPeriode("mois", "2026-12-19")).toEqual({ debut: "2026-12-01", fin: "2026-12-19" });
    expect(bornesPeriode("mois_precedent", "2027-01-10")).toEqual({ debut: "2026-12-01", fin: "2026-12-31" });
    expect(bornesPeriode("mois_precedent", "2028-03-05")).toEqual({ debut: "2028-02-01", fin: "2028-02-29" });
    expect(bornesPeriode("trois_mois", "2027-01-10")).toEqual({ debut: "2026-11-01", fin: "2027-01-10" });
    expect(bornesPeriode("annee", "2026-12-19")).toEqual({ debut: "2026-01-01", fin: "2026-12-19" });
    expect(bornesPeriode("tout", "2026-12-19")).toEqual({ debut: null, fin: null });
  });
});

describe("coûts", () => {
  it("additionne en entiers", () => {
    expect(totalDepenses([{ montant: 35000 }, { montant: 150000 }, { montant: 1 }])).toBe(185001);
    expect(totalDepenses([])).toBe(0);
  });
  it("calcule le coût au kilomètre arrondi au franc", () => {
    expect(coutParKm(185000, [120000, 125000, 122000])).toBe(37);
    expect(coutParKm(100, [0, 3])).toBe(33);
  });
  it("ne donne pas de chiffre sans distance connue", () => {
    expect(coutParKm(185000, [])).toBeNull();
    expect(coutParKm(185000, [120000])).toBeNull();
    expect(coutParKm(185000, [120000, 120000])).toBeNull();
  });
});
