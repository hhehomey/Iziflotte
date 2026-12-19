import { describe, expect, it } from "vitest";
import { dimensionsReduites } from "./compression-image";

describe("dimensionsReduites", () => {
  it("réduit le plus grand côté à 1280 en gardant les proportions", () => {
    expect(dimensionsReduites(4000, 3000)).toEqual({ largeur: 1280, hauteur: 960 });
    expect(dimensionsReduites(3000, 4000)).toEqual({ largeur: 960, hauteur: 1280 });
  });
  it("n'agrandit jamais une petite image", () => {
    expect(dimensionsReduites(800, 600)).toEqual({ largeur: 800, hauteur: 600 });
  });
});
