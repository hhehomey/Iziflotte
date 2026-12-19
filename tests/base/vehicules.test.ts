import { beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { creerBase, creerUtilisateur, enTantQue } from "./supabase-simule";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";

const AJOUT = "insert into public.vehicules (nom, immatriculation) values ($1, $2) returning id";

let db: PGlite;

beforeEach(async () => {
  db = await creerBase();
  await creerUtilisateur(db, A);
  await creerUtilisateur(db, B);
});

describe("comptes", () => {
  it("pendant le pilote, un compte est créé à l'inscription en formule pilote", async () => {
    const r = await enTantQue(db, A, "select formule, pays from public.comptes");
    expect(r.rows).toEqual([{ formule: "pilote", pays: "BJ" }]);
  });

  it("le gestionnaire ne peut pas changer sa formule lui-même", async () => {
    await db.query("update public.comptes set formule = 'gratuit' where id = $1", [A]);
    await expect(enTantQue(db, A, "update public.comptes set formule = 'pilote'")).rejects.toThrow();
    await enTantQue(db, A, "update public.comptes set pays = 'TG'");
    const r = await enTantQue(db, A, "select formule, pays from public.comptes");
    expect(r.rows).toEqual([{ formule: "gratuit", pays: "TG" }]);
  });
});

describe("formule gratuite : 1 véhicule actif", () => {
  // Formule réactivée après le pilote : on la teste explicitement.
  beforeEach(async () => {
    await db.query("update public.comptes set formule = 'gratuit'");
  });

  it("refuse un deuxième véhicule actif", async () => {
    await enTantQue(db, A, AJOUT, ["Hilux", "AB 1234 RB"]);
    await expect(enTantQue(db, A, AJOUT, ["Corolla", "CD 5678 RB"])).rejects.toThrow(/limite_formule_gratuite/);
  });

  it("accepte un nouveau véhicule après archivage de l'ancien, et refuse de désarchiver ensuite", async () => {
    const r = await enTantQue<{ id: string }>(db, A, AJOUT, ["Hilux", "AB 1234 RB"]);
    await enTantQue(db, A, "update public.vehicules set archive_le = now() where id = $1", [r.rows[0].id]);
    await enTantQue(db, A, AJOUT, ["Corolla", "CD 5678 RB"]);
    await expect(
      enTantQue(db, A, "update public.vehicules set archive_le = null where id = $1", [r.rows[0].id]),
    ).rejects.toThrow(/limite_formule_gratuite/);
  });

  it("la formule pilote n'a pas de limite", async () => {
    await db.query("update public.comptes set formule = 'pilote' where id = $1", [A]);
    for (let i = 1; i <= 5; i++) await enTantQue(db, A, AJOUT, [`Véhicule ${i}`, `AB ${1000 + i} RB`]);
    const r = await enTantQue(db, A, "select count(*)::int as n from public.vehicules");
    expect(r.rows[0]).toEqual({ n: 5 });
  });

  it("la limite de A ne dépend pas des véhicules de B", async () => {
    await enTantQue(db, B, AJOUT, ["Camion B", "ZZ 9999 RB"]);
    await enTantQue(db, A, AJOUT, ["Hilux", "AB 1234 RB"]);
  });
});

describe("véhicules : règles", () => {
  it("refuse deux véhicules actifs avec la même immatriculation", async () => {
    await enTantQue(db, A, AJOUT, ["Hilux", "AB 1234 RB"]);
    await expect(enTantQue(db, A, AJOUT, ["Doublon", "AB-1234-RB"])).rejects.toThrow();
  });

  it("le propriétaire ne peut pas être changé", async () => {
    const r = await enTantQue<{ id: string }>(db, A, AJOUT, ["Hilux", "AB 1234 RB"]);
    await enTantQue(db, A, "update public.vehicules set proprietaire = $1, nom = 'Hilux 2' where id = $2", [B, r.rows[0].id]);
    const v = await db.query<{ proprietaire: string; nom: string }>("select proprietaire, nom from public.vehicules");
    expect(v.rows[0]).toEqual({ proprietaire: A, nom: "Hilux 2" });
  });
});

describe("isolation", () => {
  it("B ne voit, ne modifie ni ne supprime les véhicules et relevés de A", async () => {
    const r = await enTantQue<{ id: string }>(db, A, AJOUT, ["Hilux", "AB 1234 RB"]);
    const id = r.rows[0].id;
    await enTantQue(db, A, "insert into public.releves_km (vehicule_id, kilometrage) values ($1, 125000)", [id]);

    expect((await enTantQue(db, B, "select * from public.vehicules")).rows).toHaveLength(0);
    expect((await enTantQue(db, B, "select * from public.releves_km")).rows).toHaveLength(0);
    expect((await enTantQue(db, B, "select * from public.vehicules_kilometrage")).rows).toHaveLength(0);
    expect((await enTantQue(db, B, "update public.vehicules set nom = 'piraté' where id = $1 returning id", [id])).rows).toHaveLength(0);
    expect((await enTantQue(db, B, "delete from public.vehicules where id = $1 returning id", [id])).rows).toHaveLength(0);
    expect((await enTantQue(db, B, "delete from public.releves_km returning id")).rows).toHaveLength(0);
    expect((await enTantQue(db, null, "select * from public.vehicules")).rows).toHaveLength(0);
  });

  it("B ne peut pas ajouter de relevé sur le véhicule de A, même en se déclarant propriétaire", async () => {
    const r = await enTantQue<{ id: string }>(db, A, AJOUT, ["Hilux", "AB 1234 RB"]);
    await expect(
      enTantQue(db, B, "insert into public.releves_km (vehicule_id, kilometrage) values ($1, 1)", [r.rows[0].id]),
    ).rejects.toThrow();
    await expect(
      enTantQue(db, B, "insert into public.releves_km (proprietaire, vehicule_id, kilometrage) values ($1, $2, 1)", [A, r.rows[0].id]),
    ).rejects.toThrow();
  });

  it("B ne peut pas créer un véhicule au nom de A", async () => {
    await expect(
      enTantQue(db, B, "insert into public.vehicules (proprietaire, nom, immatriculation) values ($1, 'x', 'AB 1111 RB')", [A]),
    ).rejects.toThrow();
  });
});

describe("kilométrage", () => {
  it("la vue donne le dernier relevé", async () => {
    const r = await enTantQue<{ id: string }>(db, A, AJOUT, ["Hilux", "AB 1234 RB"]);
    const id = r.rows[0].id;
    await enTantQue(db, A, "insert into public.releves_km (vehicule_id, kilometrage, releve_le) values ($1, 120000, '2026-11-01')", [id]);
    await enTantQue(db, A, "insert into public.releves_km (vehicule_id, kilometrage, releve_le) values ($1, 125000, '2026-12-01')", [id]);
    const k = await enTantQue(db, A, "select kilometrage from public.vehicules_kilometrage where vehicule_id = $1", [id]);
    expect(k.rows).toEqual([{ kilometrage: 125000 }]);
  });
});

describe("pilote", () => {
  it("pendant le pilote, un compte ajoute plusieurs véhicules sans limite", async () => {
    for (let i = 1; i <= 3; i++) await enTantQue(db, A, AJOUT, [`Véhicule ${i}`, `AB ${2000 + i} RB`]);
    const r = await enTantQue(db, A, "select count(*)::int as n from public.vehicules");
    expect(r.rows[0]).toEqual({ n: 3 });
  });
});
