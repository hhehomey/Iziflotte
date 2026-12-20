import { describe, expect, it } from "vitest";
import { executerAlertes, type Acces, type EcheanceOuverte, type Reservation } from "./tache-alertes";

const URL_APP = "https://app.iziflotte.com";
const A = "compte-a";
const B = "compte-b";

function echeance(id: string, date_limite: string, extra: Partial<EcheanceOuverte> = {}): EcheanceOuverte {
  return { id, vehicule_id: "v1", libelle: "Assurance", date_limite, montant_prevu: 150000, km_limite: null, vehicule: { nom: "Hilux", immatriculation: "AB 1234 RB" }, ...extra };
}

// Base simulée : la contrainte unique (échéance, palier) est reproduite.
function simuler(donnees: Record<string, EcheanceOuverte[]>, opts: { echecEnvoi?: boolean; releves?: { vehicule_id: string; kilometrage: number; releve_le: string }[] } = {}) {
  const base: Reservation[] = [];
  const envois: { a: string; sujet: string; texte: string; cle: string }[] = [];
  const acces: Acces = {
    async comptesAvecAlertes() {
      return Object.keys(donnees).map((id) => ({ id, delais_alerte: [30, 15, 7, 0] }));
    },
    async donneesCompte(id) {
      return { echeances: donnees[id], releves: opts.releves ?? [], deja: base.filter((r) => r.proprietaire === id) };
    },
    async emailDe(id) {
      return `${id}@exemple.bj`;
    },
    async reserver(lignes) {
      const nouvelles = lignes.filter((l) => !base.some((b) => b.echeance_id === l.echeance_id && b.palier === l.palier));
      base.push(...nouvelles);
      return nouvelles;
    },
    async liberer(lignes) {
      for (const l of lignes) base.splice(base.findIndex((b) => b.echeance_id === l.echeance_id && b.palier === l.palier), 1);
    },
    async envoyer(m) {
      if (opts.echecEnvoi) throw new Error("Resend indisponible");
      envois.push(m);
    },
  };
  return { acces, base, envois };
}

describe("tâche quotidienne des alertes", () => {
  it("un seul e-mail par gestionnaire, avec ses seules échéances", async () => {
    const { acces, envois } = simuler({ [A]: [echeance("e1", "2026-12-27"), echeance("e2", "2026-12-18", { libelle: "TVM" })], [B]: [echeance("e3", "2027-06-01")] });
    const bilan = await executerAlertes(acces, "2026-12-20", URL_APP);
    expect(bilan).toEqual({ comptes: 2, emails: 1, alertes: 2, echecs: 0 });
    expect(envois).toHaveLength(1);
    expect(envois[0].a).toBe(`${A}@exemple.bj`);
    expect(envois[0].sujet).toBe("IziFlotte : 1 échéance en retard");
    expect(envois[0].texte.indexOf("TVM")).toBeLessThan(envois[0].texte.indexOf("Assurance")); // retards d'abord
    expect(envois[0].cle).toBe(`alertes-${A}-2026-12-20`);
  });

  it("relancée le même jour ou le lendemain : aucun doublon", async () => {
    const { acces, envois } = simuler({ [A]: [echeance("e1", "2026-12-27")] });
    await executerAlertes(acces, "2026-12-20", URL_APP);
    await executerAlertes(acces, "2026-12-20", URL_APP);
    await executerAlertes(acces, "2026-12-21", URL_APP);
    expect(envois).toHaveLength(1);
    await executerAlertes(acces, "2026-12-27", URL_APP); // le jour même : nouvelle alerte
    expect(envois).toHaveLength(2);
    expect(envois[1].texte).toContain("Date limite aujourd'hui");
  });

  it("deux exécutions simultanées n'envoient qu'un e-mail", async () => {
    const { acces, envois } = simuler({ [A]: [echeance("e1", "2026-12-27")] });
    await Promise.all([executerAlertes(acces, "2026-12-20", URL_APP), executerAlertes(acces, "2026-12-20", URL_APP)]);
    expect(envois).toHaveLength(1);
  });

  it("si l'envoi échoue, la réservation est libérée pour réessayer", async () => {
    const s = simuler({ [A]: [echeance("e1", "2026-12-27")] }, { echecEnvoi: true });
    const bilan = await executerAlertes(s.acces, "2026-12-20", URL_APP);
    expect(bilan.echecs).toBe(1);
    expect(s.base).toHaveLength(0);
  });

  it("vidange : alerte au kilométrage estimé, signalée comme estimation", async () => {
    const releves = [
      { vehicule_id: "v1", kilometrage: 40000, releve_le: "2026-11-20" },
      { vehicule_id: "v1", kilometrage: 43000, releve_le: "2026-12-10" }, // 150 km/jour
    ];
    const { acces, envois } = simuler({ [A]: [echeance("e1", "2027-03-01", { libelle: "Vidange", km_limite: 45000 })] }, { releves });
    await executerAlertes(acces, "2026-12-20", URL_APP); // estimé 44 500 → reste 500
    expect(envois[0].texte).toContain("Encore environ 500 km avant la limite");
  });
});
