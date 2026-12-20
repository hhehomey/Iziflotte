import { describe, expect, it } from "vitest";
import { construireRapport, executerRapports, moisDuRapport, type AccesRapport, type DonneesRapport } from "./rapport-mensuel";

const URL_APP = "https://app.iziflotte.com";
const donnees: DonneesRapport = {
  vehicules: [
    { id: "v1", nom: "Hilux", immatriculation: "AB 1234 RB" },
    { id: "v2", nom: "Corolla", immatriculation: "BC 5678 RB" },
  ],
  depenses: [
    { vehicule_id: "v1", montant: 35000 },
    { vehicule_id: "v1", montant: 120000 },
    { vehicule_id: "v2", montant: 20000 },
  ],
  echeances: [
    { id: "e1", vehicule_id: "v2", libelle: "TVM", date_limite: "2026-12-28", montant_prevu: 75000 }, // en retard
    { id: "e2", vehicule_id: "v1", libelle: "Assurance", date_limite: "2027-01-15", montant_prevu: 150000 }, // ce mois
    { id: "e3", vehicule_id: "v1", libelle: "Vidange", date_limite: "2027-01-31", montant_prevu: null }, // ce mois, inconnu
    { id: "e4", vehicule_id: "v2", libelle: "Visite technique", date_limite: "2027-02-01", montant_prevu: 25000 }, // mois suivant
  ],
};

describe("période du rapport", () => {
  it("du 1er au 3 du mois seulement ; couvre le mois écoulé", () => {
    expect(moisDuRapport("2027-01-01")).toEqual({ mois: "2026-12-01", finMois: "2026-12-31", debutCourant: "2027-01-01", finCourant: "2027-01-31" });
    expect(moisDuRapport("2027-03-03")?.finMois).toBe("2027-02-28");
    expect(moisDuRapport("2028-03-02")?.finMois).toBe("2028-02-29");
    expect(moisDuRapport("2027-01-04")).toBeNull();
  });
});

describe("contenu du rapport", () => {
  const r = construireRapport(donnees, "2027-01-01", URL_APP);
  it("sujet et coûts du mois écoulé par véhicule, du plus cher au moins cher", () => {
    expect(r.sujet).toBe("IziFlotte : votre bilan de décembre 2026");
    expect(r.texte).toContain("DÉPENSES DE DÉCEMBRE 2026 : 175\u202F000\u00A0FCFA");
    expect(r.texte.indexOf("Hilux (AB 1234 RB) : 155\u202F000\u00A0FCFA · 2 dépenses")).toBeLessThan(r.texte.indexOf("Corolla (BC 5678 RB) : 20\u202F000\u00A0FCFA"));
  });
  it("retards à part, échéances du mois avec montant inconnu signalé, mois suivant exclu", () => {
    expect(r.texte).toContain("EN RETARD : 1");
    expect(r.texte).toContain("- TVM · Corolla");
    expect(r.texte).toContain("À PAYER EN JANVIER 2027 : 150\u202F000\u00A0FCFA + 1 montant inconnu");
    expect(r.texte).toContain("Vidange · Hilux · 31 janvier 2027 · montant inconnu");
    expect(r.texte).not.toContain("Visite technique");
  });
  it("textes saisis échappés dans le HTML", () => {
    const h = construireRapport({ ...donnees, vehicules: [{ id: "v1", nom: "<b>Hilux</b>", immatriculation: "AB" }] }, "2027-01-01", URL_APP).html;
    expect(h).toContain("&lt;b&gt;Hilux&lt;/b&gt;");
    expect(h).not.toContain("<b>Hilux</b>");
  });
});

describe("envoi des rapports", () => {
  function simuler(echec = false) {
    const reserves = new Set<string>();
    const envois: string[] = [];
    const acces: AccesRapport = {
      async comptesAvecRapport() {
        return [{ id: "a" }, { id: "b" }, { id: "sans-vehicule" }];
      },
      async donnees(id) {
        return id === "sans-vehicule" ? { vehicules: [], depenses: [], echeances: [] } : donnees;
      },
      async emailDe(id) {
        return `${id}@exemple.bj`;
      },
      async reserver(id, mois) {
        if (reserves.has(`${id}-${mois}`)) return false;
        reserves.add(`${id}-${mois}`);
        return true;
      },
      async liberer(id, mois) {
        reserves.delete(`${id}-${mois}`);
      },
      async envoyer(m) {
        if (echec) throw new Error("x");
        envois.push(m.a);
      },
    };
    return { acces, envois, reserves };
  }
  it("un rapport par gestionnaire ayant des véhicules, jamais deux fois", async () => {
    const s = simuler();
    expect(await executerRapports(s.acces, "2027-01-01", URL_APP)).toEqual({ envoyes: 2, echecs: 0 });
    await executerRapports(s.acces, "2027-01-02", URL_APP);
    expect(s.envois).toEqual(["a@exemple.bj", "b@exemple.bj"]);
  });
  it("rien après le 3 du mois", async () => {
    const s = simuler();
    expect(await executerRapports(s.acces, "2027-01-10", URL_APP)).toEqual({ envoyes: 0, echecs: 0 });
  });
  it("envoi échoué : réservation libérée pour réessayer le lendemain", async () => {
    const s = simuler(true);
    expect((await executerRapports(s.acces, "2027-01-01", URL_APP)).echecs).toBe(2);
    expect(s.reserves.size).toBe(0);
  });
});
