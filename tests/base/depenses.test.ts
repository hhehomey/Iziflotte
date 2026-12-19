import { beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { creerBase, creerUtilisateur, enTantQue } from "./supabase-simule";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
let db: PGlite;
let vehiculeA: string;

const AJOUT =
  "insert into public.depenses (vehicule_id, date_depense, libelle, montant, categorie, cle_client) values ($1, $2, $3, $4, $5, $6) returning id";

beforeEach(async () => {
  db = await creerBase();
  await creerUtilisateur(db, A);
  await creerUtilisateur(db, B);
  const r = await enTantQue<{ id: string }>(db, A, "insert into public.vehicules (nom, immatriculation) values ('Hilux', 'AB 1234 RB') returning id");
  vehiculeA = r.rows[0].id;
});

describe("dépenses", () => {
  it("ajoute, modifie et supprime une dépense libre", async () => {
    const r = await enTantQue<{ id: string }>(db, A, AJOUT, [vehiculeA, "2026-12-15", "Plein gasoil", 35000, "carburant", null]);
    const id = r.rows[0].id;
    await enTantQue(db, A, "update public.depenses set montant = 36000 where id = $1", [id]);
    expect((await enTantQue(db, A, "select montant from public.depenses")).rows).toEqual([{ montant: 36000 }]);
    expect((await enTantQue(db, A, "delete from public.depenses where id = $1 returning id", [id])).rows).toHaveLength(1);
  });

  it("refuse un montant nul, négatif ou une date future", async () => {
    await expect(enTantQue(db, A, AJOUT, [vehiculeA, "2026-12-15", "x", 0, "autre", null])).rejects.toThrow();
    await expect(enTantQue(db, A, AJOUT, [vehiculeA, "2026-12-15", "x", -5, "autre", null])).rejects.toThrow();
    await expect(enTantQue(db, A, AJOUT, [vehiculeA, "2099-01-01", "x", 100, "autre", null])).rejects.toThrow();
  });

  it("une dépense renvoyée deux fois avec la même clé n'est enregistrée qu'une fois", async () => {
    const cle = "22222222-2222-4222-8222-222222222222";
    await enTantQue(db, A, AJOUT, [vehiculeA, "2026-12-15", "Plein", 20000, "carburant", cle]);
    await expect(enTantQue(db, A, AJOUT, [vehiculeA, "2026-12-15", "Plein", 20000, "carburant", cle])).rejects.toThrow();
    // La même clé chez un autre compte ne gêne pas.
    const rb = await enTantQue<{ id: string }>(db, B, "insert into public.vehicules (nom, immatriculation) values ('Camion', 'ZZ 9999 RB') returning id");
    await enTantQue(db, B, AJOUT, [rb.rows[0].id, "2026-12-15", "Plein", 20000, "carburant", cle]);
  });

  it("une dépense issue d'une échéance payée est figée", async () => {
    const e = await enTantQue<{ id: string }>(
      db, A,
      "insert into public.echeances (vehicule_id, type_code, libelle, date_limite, montant_prevu, periodicite_mois) values ($1, 'assurance', 'Assurance', '2027-01-31', 150000, 12) returning id",
      [vehiculeA],
    );
    await enTantQue(db, A, "select public.renouveler_echeance($1, '2026-12-10'::date, 150000, null, false)", [e.rows[0].id]);
    expect((await enTantQue(db, A, "update public.depenses set montant = 1 returning id")).rows).toHaveLength(0);
    expect((await enTantQue(db, A, "delete from public.depenses returning id")).rows).toHaveLength(0);
    expect((await enTantQue(db, A, "select montant from public.depenses")).rows).toEqual([{ montant: 150000 }]);
  });

  it("le justificatif doit être dans le dossier du propriétaire", async () => {
    const r = await enTantQue<{ id: string }>(db, A, AJOUT, [vehiculeA, "2026-12-15", "Pneus", 80000, "reparation", null]);
    await enTantQue(db, A, "update public.depenses set justificatif_chemin = $1 where id = $2", [`${A}/recu.jpg`, r.rows[0].id]);
    await expect(
      enTantQue(db, A, "update public.depenses set justificatif_chemin = $1 where id = $2", [`${B}/recu.jpg`, r.rows[0].id]),
    ).rejects.toThrow();
  });

  it("isolation : B ne voit ni ne modifie les dépenses de A", async () => {
    const r = await enTantQue<{ id: string }>(db, A, AJOUT, [vehiculeA, "2026-12-15", "Plein", 35000, "carburant", null]);
    expect((await enTantQue(db, B, "select * from public.depenses")).rows).toHaveLength(0);
    expect((await enTantQue(db, B, "update public.depenses set montant = 1 where id = $1 returning id", [r.rows[0].id])).rows).toHaveLength(0);
    expect((await enTantQue(db, B, "delete from public.depenses where id = $1 returning id", [r.rows[0].id])).rows).toHaveLength(0);
    await expect(enTantQue(db, B, AJOUT, [vehiculeA, "2026-12-15", "x", 1, "autre", null])).rejects.toThrow();
  });
});
