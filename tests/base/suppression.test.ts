import { beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { creerBase, creerUtilisateur, enTantQue } from "./supabase-simule";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
let db: PGlite;

async function remplir(qui: string) {
  const v = (await enTantQue<{ id: string }>(db, qui, "insert into public.vehicules (nom, immatriculation) values ('Hilux', $1) returning id", [`AB 12${qui.slice(-1).toUpperCase()} RB`])).rows[0].id;
  await enTantQue(db, qui, "insert into public.releves_km (vehicule_id, kilometrage, releve_le) values ($1, 1000, '2026-12-01')", [v]);
  const e = (await enTantQue<{ id: string }>(db, qui, "insert into public.echeances (vehicule_id, type_code, libelle, date_limite, periodicite_mois) values ($1, 'assurance', 'Assurance', '2026-12-10', 12) returning id", [v])).rows[0].id;
  await enTantQue(db, qui, "select public.renouveler_echeance($1, '2026-12-05', 150000, null, false, null)", [e]); // crée dépense figée + échéance suivante
  await enTantQue(db, qui, "insert into public.depenses (vehicule_id, date_depense, libelle, montant, categorie) values ($1, '2026-12-02', 'Plein', 30000, 'carburant')", [v]);
  await db.query("insert into public.alertes_envoyees (proprietaire, echeance_id, palier) values ($1, $2, 'j7')", [qui, e]);
  await db.query("insert into public.rapports_envoyes (proprietaire, mois) values ($1, '2026-11-01')", [qui]);
}

beforeEach(async () => {
  db = await creerBase();
  await creerUtilisateur(db, A);
  await creerUtilisateur(db, B);
  await remplir(A);
  await remplir(B);
});

const compter = async (qui: string) => {
  const r = await db.query<{ n: number }>(
    `select (select count(*) from public.vehicules where proprietaire = $1)
          + (select count(*) from public.echeances where proprietaire = $1)
          + (select count(*) from public.depenses where proprietaire = $1)
          + (select count(*) from public.releves_km where proprietaire = $1)
          + (select count(*) from public.alertes_envoyees where proprietaire = $1)
          + (select count(*) from public.rapports_envoyes where proprietaire = $1) as n`,
    [qui],
  );
  return Number(r.rows[0].n);
};

describe("suppression du compte", () => {
  it("efface toutes les données de l'utilisateur, y compris les dépenses figées, et rien chez les autres", async () => {
    expect(await compter(A)).toBeGreaterThan(5);
    const avantB = await compter(B);
    await enTantQue(db, A, "select public.supprimer_mes_donnees()");
    expect(await compter(A)).toBe(0);
    expect(await compter(B)).toBe(avantB);
  });

  it("refusée à un visiteur non connecté", async () => {
    await expect(enTantQue(db, null, "select public.supprimer_mes_donnees()")).rejects.toThrow();
  });

  it("le compte de connexion se supprime ensuite sans blocage", async () => {
    await enTantQue(db, A, "select public.supprimer_mes_donnees()");
    await db.query("delete from auth.users where id = $1", [A]);
    expect((await db.query("select * from public.comptes where id = $1", [A])).rows).toHaveLength(0);
  });
});
