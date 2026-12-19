import { describe, expect, it } from "vitest";
import { etatKilometrique, kilometrageActuel, moyenneJournaliere, statutLePlusUrgent, texteKilometrique } from "./kilometrage";
import { formaterKilometrage } from "./vehicules";

const auj = "2026-12-19";

describe("moyenne journalière", () => {
  it("se calcule sur les relevés récents couvrant au moins une semaine", () => {
    // 3 000 km en 30 jours = 100 km/jour
    expect(moyenneJournaliere([{ kilometrage: 120000, releve_le: "2026-11-19" }, { kilometrage: 123000, releve_le: "2026-12-19" }], auj)).toBe(100);
  });
  it("refuse d'estimer avec un seul relevé, moins d'une semaine, ou des relevés anciens", () => {
    expect(moyenneJournaliere([{ kilometrage: 120000, releve_le: "2026-12-01" }], auj)).toBeNull();
    expect(moyenneJournaliere([{ kilometrage: 120000, releve_le: "2026-12-15" }, { kilometrage: 120500, releve_le: "2026-12-19" }], auj)).toBeNull();
    expect(moyenneJournaliere([{ kilometrage: 100000, releve_le: "2025-01-01" }, { kilometrage: 110000, releve_le: "2025-03-01" }], auj)).toBeNull();
  });
  it("ignore une distance nulle ou négative (erreur de saisie)", () => {
    expect(moyenneJournaliere([{ kilometrage: 120000, releve_le: "2026-11-19" }, { kilometrage: 119000, releve_le: "2026-12-19" }], auj)).toBeNull();
  });
});

describe("kilométrage actuel", () => {
  const releves = [{ kilometrage: 120000, releve_le: "2026-11-09" }, { kilometrage: 123000, releve_le: "2026-12-09" }];
  it("estime à aujourd'hui à partir de l'usage moyen, et le signale", () => {
    expect(kilometrageActuel(releves, auj)).toEqual({ kilometrage: 124000, estime: true, releveLe: "2026-12-09" });
  });
  it("donne le relevé tel quel s'il est du jour ou si l'usage est inconnu", () => {
    expect(kilometrageActuel([{ kilometrage: 123000, releve_le: auj }], auj)).toEqual({ kilometrage: 123000, estime: false, releveLe: auj });
    expect(kilometrageActuel([{ kilometrage: 123000, releve_le: "2026-12-01" }], auj)).toEqual({ kilometrage: 123000, estime: false, releveLe: "2026-12-01" });
    expect(kilometrageActuel([], auj)).toBeNull();
  });
});

describe("état au kilomètre", () => {
  const releves = [{ kilometrage: 120000, releve_le: "2026-11-09" }, { kilometrage: 123000, releve_le: "2026-12-09" }]; // 100 km/j, ~124 000 aujourd'hui
  it("à jour, avec date estimée d'atteinte", () => {
    expect(etatKilometrique(129000, releves, auj)).toEqual({ statut: "a_jour", kmActuel: 124000, estime: true, reste: 5000, dateEstimee: "2027-02-07" });
  });
  it("à venir sous 500 km", () => {
    expect(etatKilometrique(124400, releves, auj)?.statut).toBe("a_venir");
    expect(etatKilometrique(124500, releves, auj)?.statut).toBe("a_venir");
    expect(etatKilometrique(124501, releves, auj)?.statut).toBe("a_jour");
  });
  it("en retard dès que la limite est atteinte", () => {
    const e = etatKilometrique(124000, releves, auj);
    expect(e?.statut).toBe("en_retard");
    expect(e?.dateEstimee).toBeNull();
  });
  it("sans relevé, pas d'état au kilomètre", () => {
    expect(etatKilometrique(129000, [], auj)).toBeNull();
  });
  it("texte clair, avec « environ » quand c'est une estimation", () => {
    expect(texteKilometrique({ statut: "a_jour", kmActuel: 124000, estime: true, reste: 5000, dateEstimee: null }, formaterKilometrage)).toBe("Encore environ 5\u202F000\u00A0km");
    expect(texteKilometrique({ statut: "en_retard", kmActuel: 124300, estime: false, reste: -300, dateEstimee: null }, formaterKilometrage)).toBe("Dépassé de 300\u00A0km");
  });
});

describe("le premier des deux atteint", () => {
  it("garde l'état le plus urgent", () => {
    expect(statutLePlusUrgent("a_jour", "a_venir")).toBe("a_venir");
    expect(statutLePlusUrgent("en_retard", "a_jour")).toBe("en_retard");
    expect(statutLePlusUrgent("a_venir", null)).toBe("a_venir");
  });
});

import { etatEcheance } from "./etat-echeance";

describe("état complet d'une échéance", () => {
  const releves = [{ kilometrage: 120000, releve_le: "2026-11-09" }, { kilometrage: 123000, releve_le: "2026-12-09" }];
  it("la vidange dont le kilométrage est dépassé est en retard même si la date est loin", () => {
    expect(etatEcheance({ date_limite: "2027-03-01", km_limite: 123500 }, releves, auj).statut).toBe("en_retard");
  });
  it("sans kilométrage, seule la date compte", () => {
    expect(etatEcheance({ date_limite: "2027-03-01", km_limite: null }, releves, auj)).toEqual({ statut: "a_jour", km: null });
  });
});
