import { afterEach, describe, expect, it, vi } from "vitest";
import { configSupabase } from "./config";

afterEach(() => vi.unstubAllEnvs());

describe("configSupabase", () => {
  it("signale une variable absente", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "cle");
    expect(configSupabase()).toEqual({ ok: false, probleme: expect.stringContaining("NEXT_PUBLIC_SUPABASE_URL") });
  });
  it("corrige une adresse collée avec /rest/v1/", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", " https://abc.supabase.co/rest/v1/ ");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_x");
    expect(configSupabase()).toEqual({ ok: true, url: "https://abc.supabase.co", cle: "sb_publishable_x" });
  });
  it("refuse une adresse invalide", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "abc.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "x");
    expect(configSupabase().ok).toBe(false);
  });
});
