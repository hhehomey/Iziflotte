import { describe, expect, it } from "vitest";
import { estMontantValide, formaterFCFA, lireMontantSaisi } from "./argent";

describe("formaterFCFA", () => {
  it("écrit FCFA en toutes lettres avec séparateur de milliers", () => {
    expect(formaterFCFA(485000)).toBe("485\u202F000\u00A0FCFA");
    expect(formaterFCFA(0)).toBe("0\u00A0FCFA");
    expect(formaterFCFA(1234567)).toBe("1\u202F234\u202F567\u00A0FCFA");
  });
  it("gère les montants négatifs", () => {
    expect(formaterFCFA(-2500)).toBe("−2\u202F500\u00A0FCFA");
  });
  it("refuse les flottants", () => {
    expect(() => formaterFCFA(10.5)).toThrow();
    expect(estMontantValide(10.5)).toBe(false);
  });
});

describe("lireMontantSaisi", () => {
  it("accepte les formats courants", () => {
    expect(lireMontantSaisi("485 000")).toBe(485000);
    expect(lireMontantSaisi("485000")).toBe(485000);
    expect(lireMontantSaisi("485.000")).toBe(485000);
    expect(lireMontantSaisi("12 500 FCFA")).toBe(12500);
  });
  it("refuse les saisies invalides", () => {
    expect(lireMontantSaisi("")).toBeNull();
    expect(lireMontantSaisi("12,5")).toBeNull();
    expect(lireMontantSaisi("-300")).toBeNull();
    expect(lireMontantSaisi("abc")).toBeNull();
  });
});
