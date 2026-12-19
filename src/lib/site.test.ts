import { afterEach, describe, expect, it, vi } from "vitest";
import { adresseSite } from "./site";

afterEach(() => vi.unstubAllEnvs());

describe("adresseSite", () => {
  it("utilise NEXT_PUBLIC_SITE_URL en priorité, sans barre finale", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://app.iziflotte.com/");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "iziflotte.vercel.app");
    expect(adresseSite()).toBe("https://app.iziflotte.com");
  });
  it("se rabat sur le domaine de production Vercel", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "app.iziflotte.com");
    expect(adresseSite()).toBe("https://app.iziflotte.com");
  });
  it("utilise localhost seulement en développement", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
    expect(adresseSite()).toBe("http://localhost:3000");
  });
});
