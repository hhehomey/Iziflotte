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

describe("photos des véhicules", () => {
  it("le stockage « photos » est privé et limité aux images compressées", async () => {
    const r = await db.query("select public, file_size_limit::int as taille, allowed_mime_types from storage.buckets where id = 'photos'");
    expect(r.rows[0]).toEqual({ public: false, taille: 2097152, allowed_mime_types: ["image/jpeg", "image/webp"] });
  });

  it("chacun dépose et lit seulement dans son propre dossier", async () => {
    await enTantQue(db, A, "insert into storage.objects (bucket_id, name) values ('photos', $1)", [`${A}/hilux.jpg`]);
    await expect(
      enTantQue(db, A, "insert into storage.objects (bucket_id, name) values ('photos', $1)", [`${B}/piege.jpg`]),
    ).rejects.toThrow();
    expect((await enTantQue(db, A, "select name from storage.objects")).rows).toHaveLength(1);
    expect((await enTantQue(db, B, "select name from storage.objects")).rows).toHaveLength(0);
    expect((await enTantQue(db, null, "select name from storage.objects")).rows).toHaveLength(0);
    expect((await enTantQue(db, B, "delete from storage.objects returning name")).rows).toHaveLength(0);
  });

  it("un véhicule ne peut pointer que vers une photo de son propriétaire", async () => {
    const r = await enTantQue<{ id: string }>(db, A, "insert into public.vehicules (nom, immatriculation) values ('Hilux', 'AB 1234 RB') returning id");
    await enTantQue(db, A, "update public.vehicules set photo_chemin = $1 where id = $2", [`${A}/hilux.jpg`, r.rows[0].id]);
    await expect(
      enTantQue(db, A, "update public.vehicules set photo_chemin = $1 where id = $2", [`${B}/photo.jpg`, r.rows[0].id]),
    ).rejects.toThrow();
    await expect(
      enTantQue(db, A, "update public.vehicules set photo_chemin = '../../etc/passwd' where id = $1", [r.rows[0].id]),
    ).rejects.toThrow();
  });
});
