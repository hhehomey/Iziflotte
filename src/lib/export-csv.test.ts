import { describe, expect, it } from "vitest";
import { bornesPeriode } from "./depenses";
import { BOM, celluleTexte, construireCsv, nomFichierExport } from "./export-csv";

const hilux = { nom: "Hilux livraison", immatriculation: "AB 1234 RB" };

describe("export CSV des dépenses", () => {
  const csv = construireCsv([
    { date_depense: "2026-12-05", libelle: "Plein gasoil", montant: 35000, categorie: "carburant", vehicule: hilux },
    { date_depense: "2026-12-18", libelle: 'Pneu "Michelin"; pose', montant: 1250000, categorie: "reparation", vehicule: hilux },
  ]);

  it("commence par le BOM UTF-8 et utilise le point-virgule", () => {
    expect(csv.startsWith(BOM)).toBe(true);
    expect(new TextEncoder().encode(csv).slice(0, 3)).toEqual(new Uint8Array([0xef, 0xbb, 0xbf]));
    expect(csv.split("\r\n")[0]).toBe(`${BOM}Date;Véhicule;Immatriculation;Catégorie;Libellé;Montant (FCFA)`);
  });

  it("une ligne par dépense : date française, montant entier sans espace", () => {
    const lignes = csv.split("\r\n");
    expect(lignes[1]).toBe("05/12/2026;Hilux livraison;AB 1234 RB;Carburant;Plein gasoil;35000");
    expect(lignes[2]).toBe('18/12/2026;Hilux livraison;AB 1234 RB;Réparation;"Pneu ""Michelin""; pose";1250000');
    expect(lignes).toHaveLength(4); // entête, 2 lignes, fin de fichier
  });

  it("neutralise les formules (injection dans Excel)", () => {
    expect(celluleTexte("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(celluleTexte("+229 97 00 00 00")).toBe("'+229 97 00 00 00");
    expect(celluleTexte("-10")).toBe("'-10");
    expect(celluleTexte("@SOMME")).toBe("'@SOMME");
    expect(celluleTexte("Vidange 5000 km")).toBe("Vidange 5000 km");
  });

  it("retours à la ligne dans un libellé : cellule entre guillemets", () => {
    expect(celluleTexte("ligne 1\r\nligne 2")).toBe('"ligne 1\nligne 2"');
  });

  it("refuse un montant non entier", () => {
    expect(() => construireCsv([{ date_depense: "2026-12-05", libelle: "x", montant: 10.5, categorie: "autre", vehicule: hilux }])).toThrow();
  });

  it("export vide : entête seule", () => {
    expect(construireCsv([])).toBe(`${BOM}Date;Véhicule;Immatriculation;Catégorie;Libellé;Montant (FCFA)\r\n`);
  });

  it("nom du fichier", () => {
    expect(nomFichierExport("2026-12-01", "2026-12-20", "2026-12-20")).toBe("iziflotte-depenses-2026-12-01-au-2026-12-20.csv");
    expect(nomFichierExport(null, null, "2026-12-20")).toBe("iziflotte-depenses-jusqu-au-2026-12-20.csv");
  });
});

describe("période « l'an dernier »", () => {
  it("du 1er janvier au 31 décembre de l'année précédente", () => {
    expect(bornesPeriode("annee_precedente", "2026-12-20")).toEqual({ debut: "2025-01-01", fin: "2025-12-31" });
  });
});
