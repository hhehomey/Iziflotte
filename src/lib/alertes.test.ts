import { describe, expect, it } from "vitest";
import { alertesDuJour, construireEmail, echapperHtml, DELAIS_PAR_DEFAUT } from "./alertes";

const auj = "2026-12-20";
const sans = new Set<string>();
const d = DELAIS_PAR_DEFAUT;

describe("alertes du jour : par date", () => {
  it("rien avant le premier délai", () => {
    expect(alertesDuJour({ date_limite: "2027-01-20", km: null }, auj, d, sans)).toBeNull(); // 31 jours
  });
  it("30 jours avant, puis 15, 7 et le jour même, chacune une seule fois", () => {
    expect(alertesDuJour({ date_limite: "2027-01-19", km: null }, auj, d, sans)).toEqual({ paliers: ["j30"], raisons: ["Date limite dans 30 jours"] });
    expect(alertesDuJour({ date_limite: "2027-01-10", km: null }, auj, d, new Set(["j30"]))).toBeNull(); // 21 jours : déjà prévenu
    expect(alertesDuJour({ date_limite: "2027-01-04", km: null }, auj, d, new Set(["j30"]))?.paliers).toEqual(["j15"]);
    expect(alertesDuJour({ date_limite: "2026-12-27", km: null }, auj, d, new Set(["j30", "j15"]))?.paliers).toEqual(["j7"]);
    expect(alertesDuJour({ date_limite: auj, km: null }, auj, d, new Set(["j30", "j15", "j7"]))).toEqual({ paliers: ["j0"], raisons: ["Date limite aujourd'hui"] });
    expect(alertesDuJour({ date_limite: auj, km: null }, auj, d, new Set(["j30", "j15", "j7", "j0"]))).toBeNull();
  });
  it("échéance saisie tard (dans 5 jours) : une seule alerte, les délais passés sont marqués", () => {
    expect(alertesDuJour({ date_limite: "2026-12-25", km: null }, auj, d, sans)).toEqual({ paliers: ["j30", "j15", "j7"], raisons: ["Date limite dans 5 jours"] });
  });
  it("en retard : une seule alerte « retard », jamais répétée", () => {
    expect(alertesDuJour({ date_limite: "2026-12-17", km: null }, auj, d, new Set(["j30", "j15", "j7", "j0"]))).toEqual({ paliers: ["retard"], raisons: ["Date limite dépassée de 3 jours"] });
    expect(alertesDuJour({ date_limite: "2026-12-19", km: null }, auj, d, sans)?.raisons).toEqual(["Date limite dépassée d'un jour"]);
    expect(alertesDuJour({ date_limite: "2026-12-10", km: null }, auj, d, new Set(["retard"]))).toBeNull();
  });
  it("respecte les délais choisis par le gestionnaire", () => {
    expect(alertesDuJour({ date_limite: "2027-01-19", km: null }, auj, [15, 0], sans)).toBeNull();
    expect(alertesDuJour({ date_limite: "2027-01-04", km: null }, auj, [15, 0], sans)?.paliers).toEqual(["j15"]);
  });
});

describe("alertes du jour : kilométrage", () => {
  const km = (statut: "a_jour" | "a_venir" | "en_retard", reste: number, estime = true) => ({ statut, kmActuel: 0, estime, reste, dateEstimee: null });
  it("à l'approche puis au dépassement, chacune une fois", () => {
    expect(alertesDuJour({ date_limite: "2027-03-20", km: km("a_venir", 420) }, auj, d, sans)).toEqual({ paliers: ["km_bientot"], raisons: ["Encore environ 420 km avant la limite"] });
    expect(alertesDuJour({ date_limite: "2027-03-20", km: km("a_venir", 300) }, auj, d, new Set(["km_bientot"]))).toBeNull();
    expect(alertesDuJour({ date_limite: "2027-03-20", km: km("en_retard", -150, false) }, auj, d, new Set(["km_bientot"]))).toEqual({ paliers: ["km_retard"], raisons: ["Kilométrage dépassé de 150 km"] });
  });
  it("date et kilométrage peuvent se cumuler dans une même alerte", () => {
    expect(alertesDuJour({ date_limite: "2026-12-27", km: km("a_venir", 400, false) }, auj, d, sans)).toEqual({
      paliers: ["j30", "j15", "j7", "km_bientot"],
      raisons: ["Date limite dans 7 jours", "Encore 400 km avant la limite"],
    });
  });
});

describe("e-mail", () => {
  const ligne = {
    vehicule: "Hilux <livraison>",
    immatriculation: "AB 1234 RB",
    libelle: "Assurance",
    date_limite: "2026-12-27",
    montant_prevu: 150000,
    raisons: ["Date limite dans 7 jours"],
    retard: false,
    lien: "https://app.iziflotte.com/echeances/x",
  };
  it("échappe les textes saisis (pas d'injection HTML)", () => {
    expect(echapperHtml(`<a href="x">'`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;");
    const e = construireEmail([ligne], "https://app.iziflotte.com");
    expect(e.html).toContain("Hilux &lt;livraison&gt;");
    expect(e.html).not.toContain("Hilux <livraison>");
  });
  it("sujet, montant en FCFA et lien pour arrêter les e-mails", () => {
    const e = construireEmail([ligne, { ...ligne, retard: true, libelle: "TVM" }], "https://app.iziflotte.com");
    expect(e.sujet).toBe("IziFlotte : 1 échéance en retard");
    expect(e.texte).toContain("150\u202F000\u00A0FCFA");
    expect(e.texte).toContain("https://app.iziflotte.com/reglages");
    expect(construireEmail([ligne], "https://app.iziflotte.com").sujet).toBe("IziFlotte : 1 échéance à préparer");
  });
});
