import { beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { creerBase, creerUtilisateur, enTantQue } from "./supabase-simule";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
let db: PGlite;

beforeEach(async () => {
  db = await creerBase();
  await creerUtilisateur(db, A);
  await creerUtilisateur(db, B);
});

describe("rapports mensuels", () => {
  it("un seul rapport par mois et par gestionnaire", async () => {
    await db.query("insert into public.rapports_envoyes (proprietaire, mois) values ($1, '2026-11-01')", [A]);
    await expect(db.query("insert into public.rapports_envoyes (proprietaire, mois) values ($1, '2026-11-01')", [A])).rejects.toThrow();
    await db.query("insert into public.rapports_envoyes (proprietaire, mois) values ($1, '2026-11-01')", [B]);
    await expect(db.query("insert into public.rapports_envoyes (proprietaire, mois) values ($1, '2026-11-15')", [A])).rejects.toThrow();
  });

  it("lecture de son seul historique, aucune écriture depuis l'application", async () => {
    await db.query("insert into public.rapports_envoyes (proprietaire, mois) values ($1, '2026-11-01')", [A]);
    expect((await enTantQue(db, A, "select mois::text from public.rapports_envoyes")).rows).toEqual([{ mois: "2026-11-01" }]);
    expect((await enTantQue(db, B, "select * from public.rapports_envoyes")).rows).toHaveLength(0);
    await expect(enTantQue(db, A, "insert into public.rapports_envoyes (proprietaire, mois) values ($1, '2026-12-01')", [A])).rejects.toThrow();
    await expect(enTantQue(db, A, "delete from public.rapports_envoyes")).rejects.toThrow();
  });

  it("le gestionnaire peut arrêter le rapport", async () => {
    await enTantQue(db, A, "update public.comptes set rapport_mensuel = false");
    expect((await enTantQue(db, A, "select rapport_mensuel from public.comptes")).rows).toEqual([{ rapport_mensuel: false }]);
  });
});
