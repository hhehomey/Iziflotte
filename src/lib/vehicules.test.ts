import { describe, expect, it } from "vitest";
import {
  formaterKilometrage,
  immatriculationValide,
  lireKilometrage,
  normaliserImmatriculation,
  validerVehicule,
} from "./vehicules";

function formulaire(champs: Record<string, string>) {
  const f = new FormData();
  Object.entries(champs).forEach(([k, v]) => f.set(k, v));
  return f;
}

describe("immatriculation", () => {
  it("normalise la saisie", () => {
    expect(normaliserImmatriculation("  ab  1234   rb ")).toBe("AB 1234 RB");
    expect(normaliserImmatriculation("ab-1234-rb")).toBe("AB-1234-RB");
  });
  it("accepte les formats courants et refuse le reste", () => {
    expect(immatriculationValide("AB 1234 RB")).toBe(true);
    expect(immatriculationValide("1234 RB4")).toBe(true);
    expect(immatriculationValide("A")).toBe(false);
    expect(immatriculationValide("AB 12#4")).toBe(false);
    expect(immatriculationValide(" AB1234")).toBe(false);
  });
});

describe("kilométrage", () => {
  it("lit les saisies courantes", () => {
    expect(lireKilometrage("125 400")).toBe(125400);
    expect(lireKilometrage("125.400 km")).toBe(125400);
    expect(lireKilometrage("0")).toBe(0);
  });
  it("refuse les saisies invalides", () => {
    expect(lireKilometrage("")).toBeNull();
    expect(lireKilometrage("-5")).toBeNull();
    expect(lireKilometrage("12,5")).toBeNull();
    expect(lireKilometrage("6000000")).toBeNull();
  });
  it("s'affiche avec séparateur de milliers", () => {
    expect(formaterKilometrage(125400)).toBe("125\u202F400\u00A0km");
  });
});

describe("validerVehicule", () => {
  it("accepte un véhicule complet", () => {
    const r = validerVehicule(
      formulaire({ nom: " Hilux  livraison ", immatriculation: "ab 1234 rb", annee: "2019", carburant: "diesel", statut: "en_service", marque: "Toyota" }),
      2026,
    );
    expect(r).toEqual({
      ok: true,
      vehicule: { nom: "Hilux livraison", immatriculation: "AB 1234 RB", marque: "Toyota", modele: null, annee: 2019, carburant: "diesel", statut: "en_service" },
    });
  });
  it("exige un nom et une immatriculation valide", () => {
    expect(validerVehicule(formulaire({ nom: "", immatriculation: "AB 1234 RB" })).ok).toBe(false);
    expect(validerVehicule(formulaire({ nom: "Camion", immatriculation: "??" })).ok).toBe(false);
  });
  it("refuse une année hors limites", () => {
    expect(validerVehicule(formulaire({ nom: "Camion", immatriculation: "AB 1234 RB", annee: "1900" }), 2026).ok).toBe(false);
    expect(validerVehicule(formulaire({ nom: "Camion", immatriculation: "AB 1234 RB", annee: "2028" }), 2026).ok).toBe(false);
    expect(validerVehicule(formulaire({ nom: "Camion", immatriculation: "AB 1234 RB", annee: "2027" }), 2026).ok).toBe(true);
  });
  it("ignore un carburant inconnu et refuse un statut inconnu", () => {
    const r = validerVehicule(formulaire({ nom: "Camion", immatriculation: "AB 1234 RB", carburant: "fioul" }));
    expect(r.ok && r.vehicule.carburant).toBeNull();
    expect(validerVehicule(formulaire({ nom: "Camion", immatriculation: "AB 1234 RB", statut: "vole" })).ok).toBe(false);
  });
});
