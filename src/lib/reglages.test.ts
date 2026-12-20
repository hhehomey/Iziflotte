import { describe, expect, it } from "vitest";
import { libelleDelai, lireDelais } from "./reglages";

describe("réglages des alertes", () => {
  it("garde les délais proposés, triés, sans doublon", () => {
    expect(lireDelais(["7", "30", "0", "7"])).toEqual([30, 7, 0]);
  });
  it("ignore les valeurs inventées et refuse une liste vide", () => {
    expect(lireDelais(["400", "-1", "abc", "2.5"])).toBeNull();
    expect(lireDelais([])).toBeNull();
  });
  it("libellés", () => {
    expect([0, 1, 15].map(libelleDelai)).toEqual(["Le jour même", "La veille", "15 jours avant"]);
  });
});
