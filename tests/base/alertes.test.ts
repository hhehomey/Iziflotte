import { beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { creerBase, creerUtilisateur, enTantQue } from "./supabase-simule";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
let db: PGlite;
let echeanceA: string;

beforeEach(async () => {
  db = await creerBase();
  await creerUtilisateur(db, A);
  await creerUtilisateur(db, B);
  const v = await enTantQue<{ id: string }>(db, A, "insert into public.vehicules (nom, immatriculation) values ('Hilux', 'AB 1234 RB') returning id");
  const e = await enTantQue<{ id: string }>(db, A, "insert into public.echeances (vehicule_id, type_code, libelle, date_limite) values ($1, 'assurance', 'Assurance', '2027-01-31') returning id", [v.rows[0].id]);
  echeanceA = e.rows[0].id;
});

describe("alertes envoyées", () => {
  it("une même alerte (échéance, palier) ne peut être enregistrée qu'une fois", async () => {
    await db.query("insert into public.alertes_envoyees (proprietaire, echeance_id, palier) values ($1, $2, 'j30')", [A, echeanceA]);
    await expect(db.query("insert into public.alertes_envoyees (proprietaire, echeance_id, palier) values ($1, $2, 'j30')", [A, echeanceA])).rejects.toThrow();
    await db.query("insert into public.alertes_envoyees (proprietaire, echeance_id, palier) values ($1, $2, 'j15')", [A, echeanceA]);
  });

  it("le gestionnaire lit son historique mais ne peut rien écrire ; un autre compte ne voit rien", async () => {
    await db.query("insert into public.alertes_envoyees (proprietaire, echeance_id, palier) values ($1, $2, 'j7')", [A, echeanceA]);
    expect((await enTantQue(db, A, "select palier from public.alertes_envoyees")).rows).toEqual([{ palier: "j7" }]);
    expect((await enTantQue(db, B, "select * from public.alertes_envoyees")).rows).toHaveLength(0);
    await expect(enTantQue(db, A, "insert into public.alertes_envoyees (proprietaire, echeance_id, palier) values ($1, $2, 'j0')", [A, echeanceA])).rejects.toThrow();
    await expect(enTantQue(db, A, "delete from public.alertes_envoyees")).rejects.toThrow();
  });

  it("le gestionnaire peut couper les e-mails d'alerte, pas changer sa formule", async () => {
    await enTantQue(db, A, "update public.comptes set alertes_email = false, delais_alerte = '{15,0}'");
    expect((await enTantQue(db, A, "select alertes_email, delais_alerte from public.comptes")).rows).toEqual([{ alertes_email: false, delais_alerte: [15, 0] }]);
    await expect(enTantQue(db, A, "update public.comptes set formule = 'gratuit'")).rejects.toThrow();
  });

  it("refuse un palier inconnu", async () => {
    await expect(db.query("insert into public.alertes_envoyees (proprietaire, echeance_id, palier) values ($1, $2, 'demain')", [A, echeanceA])).rejects.toThrow();
  });
});
