import { beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { creerBase, creerUtilisateur, enTantQue } from "./supabase-simule";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";

let db: PGlite;
let vehiculeA: string;

async function ajouterEcheance(
  qui: string,
  vehicule: string,
  valeurs: { type?: string; libelle?: string; date?: string; montant?: number | null; periodicite?: number | null } = {},
) {
  const r = await enTantQue<{ id: string }>(
    db,
    qui,
    `insert into public.echeances (vehicule_id, type_code, libelle, date_limite, montant_prevu, periodicite_mois)
     values ($1, $2, $3, $4, $5, $6) returning id`,
    [
      vehicule,
      valeurs.type ?? "assurance",
      valeurs.libelle ?? "Assurance",
      valeurs.date ?? "2027-01-31",
      valeurs.montant === undefined ? 150000 : valeurs.montant,
      valeurs.periodicite === undefined ? 12 : valeurs.periodicite,
    ],
  );
  return r.rows[0].id;
}

async function renouveler(qui: string, id: string, date: string, montant: number | null, prochaine: string | null = null, sansSuite = false) {
  const r = await enTantQue<{ suivante: string | null }>(
    db,
    qui,
    "select public.renouveler_echeance($1, $2::date, $3, $4::date, $5) as suivante",
    [id, date, montant, prochaine, sansSuite],
  );
  return r.rows[0].suivante;
}

beforeEach(async () => {
  db = await creerBase();
  await creerUtilisateur(db, A);
  await creerUtilisateur(db, B);
  const r = await enTantQue<{ id: string }>(
    db,
    A,
    "insert into public.vehicules (nom, immatriculation) values ('Hilux', 'AB 1234 RB') returning id",
  );
  vehiculeA = r.rows[0].id;
});

describe("types d'échéance", () => {
  it("les types du Bénin sont lisibles et non modifiables par un gestionnaire", async () => {
    const r = await enTantQue<{ code: string }>(db, A, "select code from public.types_echeance where pays = 'BJ' order by ordre");
    expect(r.rows.map((t) => t.code)).toEqual(["assurance", "tvm", "visite_technique", "vidange", "autre"]);
    const f = await enTantQue(db, A, "select code, periodicite_mois from public.types_echeance where pays = 'BJ' and periodicite_mois is not null order by ordre");
    expect(f.rows).toEqual([
      { code: "assurance", periodicite_mois: 12 },
      { code: "tvm", periodicite_mois: 12 },
      { code: "visite_technique", periodicite_mois: 12 },
      { code: "vidange", periodicite_mois: 3 },
    ]);
    await expect(enTantQue(db, A, "update public.types_echeance set periodicite_mois = 1")).rejects.toThrow();
    await expect(
      enTantQue(db, A, "insert into public.types_echeance (pays, code, libelle, categorie_depense) values ('BJ','x','x','autre')"),
    ).rejects.toThrow();
  });
});

describe("renouvellement", () => {
  it("clôt l'échéance, crée la dépense une fois et l'échéance suivante à la bonne date", async () => {
    const id = await ajouterEcheance(A, vehiculeA, { date: "2027-01-31", periodicite: 12 });
    const suivante = await renouveler(A, id, "2026-12-10", 152000);

    const e = await enTantQue<{ statut: string; montant_paye: number; depense_id: string; suivante_id: string }>(
      db, A, "select statut, montant_paye, depense_id, suivante_id from public.echeances where id = $1", [id]);
    expect(e.rows[0]).toMatchObject({ statut: "cloturee", montant_paye: 152000, suivante_id: suivante });

    const d = await enTantQue(db, A, "select montant, categorie, date_depense::text as date, libelle from public.depenses");
    expect(d.rows).toEqual([{ montant: 152000, categorie: "assurance", date: "2026-12-10", libelle: "Assurance" }]);

    const s = await enTantQue(db, A, "select date_limite::text as date, statut, montant_prevu from public.echeances where id = $1", [suivante]);
    expect(s.rows[0]).toEqual({ date: "2028-01-31", statut: "ouverte", montant_prevu: 150000 });
  });

  it("gère les fins de mois (31 janvier + 1 mois = 28 février)", async () => {
    const id = await ajouterEcheance(A, vehiculeA, { date: "2027-01-31", periodicite: 1 });
    const suivante = await renouveler(A, id, "2026-12-12", 1000);
    const s = await enTantQue(db, A, "select date_limite::text as date from public.echeances where id = $1", [suivante]);
    expect(s.rows[0]).toEqual({ date: "2027-02-28" });
  });

  it("utilise la date choisie par le gestionnaire si elle est donnée", async () => {
    const id = await ajouterEcheance(A, vehiculeA, { date: "2027-03-31", periodicite: 12 });
    const suivante = await renouveler(A, id, "2026-12-13", 25000, "2028-04-30");
    const s = await enTantQue(db, A, "select date_limite::text as date from public.echeances where id = $1", [suivante]);
    expect(s.rows[0]).toEqual({ date: "2028-04-30" });
  });

  it("refuse un deuxième renouvellement de la même échéance (pas de double dépense)", async () => {
    const id = await ajouterEcheance(A, vehiculeA);
    await renouveler(A, id, "2026-12-10", 150000);
    await expect(renouveler(A, id, "2026-12-11", 150000)).rejects.toThrow(/echeance_deja_cloturee/);
    const d = await enTantQue<{ n: number }>(db, A, "select count(*)::int as n from public.depenses");
    expect(d.rows[0].n).toBe(1);
  });

  it("sans montant payé, aucune dépense n'est créée", async () => {
    const id = await ajouterEcheance(A, vehiculeA);
    await renouveler(A, id, "2026-12-10", null);
    await renouveler(A, (await enTantQue<{ id: string }>(db, A, "select id from public.echeances where statut = 'ouverte'")).rows[0].id, "2026-12-11", 0);
    const d = await enTantQue<{ n: number }>(db, A, "select count(*)::int as n from public.depenses");
    expect(d.rows[0].n).toBe(0);
  });

  it("sans périodicité ni date, aucune échéance suivante ; « sans suite » l'empêche aussi", async () => {
    const id1 = await ajouterEcheance(A, vehiculeA, { type: "autre", libelle: "Carte de transport", periodicite: null });
    expect(await renouveler(A, id1, "2026-12-10", 5000)).toBeNull();
    const id2 = await ajouterEcheance(A, vehiculeA, { periodicite: 12 });
    expect(await renouveler(A, id2, "2026-12-10", 5000, null, true)).toBeNull();
    const ouvertes = await enTantQue<{ n: number }>(db, A, "select count(*)::int as n from public.echeances where statut = 'ouverte'");
    expect(ouvertes.rows[0].n).toBe(0);
  });

  it("refuse un montant négatif et une date de paiement dans le futur", async () => {
    const id = await ajouterEcheance(A, vehiculeA);
    await expect(renouveler(A, id, "2026-12-10", -1)).rejects.toThrow(/montant_invalide/);
    await expect(renouveler(A, id, "2099-01-01", 100)).rejects.toThrow(/date_paiement_invalide/);
  });
});

describe("historique protégé", () => {
  it("une échéance clôturée ne peut être ni modifiée ni supprimée", async () => {
    const id = await ajouterEcheance(A, vehiculeA);
    await renouveler(A, id, "2026-12-10", 150000);
    const m = await enTantQue(db, A, "update public.echeances set libelle = 'x' where id = $1 returning id", [id]);
    expect(m.rows).toHaveLength(0);
    const s = await enTantQue(db, A, "delete from public.echeances where id = $1 returning id", [id]);
    expect(s.rows).toHaveLength(0);
  });

  it("le gestionnaire ne peut pas clôturer à la main (champs de clôture réservés)", async () => {
    const id = await ajouterEcheance(A, vehiculeA);
    await expect(enTantQue(db, A, "update public.echeances set statut = 'cloturee', cloturee_le = current_date where id = $1", [id])).rejects.toThrow();
    await expect(enTantQue(db, A, "insert into public.echeances (vehicule_id, type_code, libelle, date_limite, statut, cloturee_le) values ($1, 'autre', 'x', '2027-01-01', 'cloturee', current_date)", [vehiculeA])).rejects.toThrow();
  });

  it("un véhicule avec une échéance ne peut plus être supprimé", async () => {
    await ajouterEcheance(A, vehiculeA);
    await expect(enTantQue(db, A, "delete from public.vehicules where id = $1", [vehiculeA])).rejects.toThrow();
  });
});

describe("isolation", () => {
  it("B ne voit ni les échéances ni les dépenses de A", async () => {
    const id = await ajouterEcheance(A, vehiculeA);
    await renouveler(A, id, "2026-12-10", 150000);
    expect((await enTantQue(db, B, "select * from public.echeances")).rows).toHaveLength(0);
    expect((await enTantQue(db, B, "select * from public.depenses")).rows).toHaveLength(0);
    expect((await enTantQue(db, null, "select * from public.echeances")).rows).toHaveLength(0);
  });

  it("B ne peut pas renouveler une échéance de A", async () => {
    const id = await ajouterEcheance(A, vehiculeA);
    await expect(renouveler(B, id, "2026-12-10", 1)).rejects.toThrow(/echeance_introuvable/);
    const e = await enTantQue<{ statut: string }>(db, A, "select statut from public.echeances where id = $1", [id]);
    expect(e.rows[0].statut).toBe("ouverte");
  });

  it("un visiteur non connecté ne peut pas appeler le renouvellement", async () => {
    const id = await ajouterEcheance(A, vehiculeA);
    await expect(renouveler(null as unknown as string, id, "2026-12-10", 1)).rejects.toThrow();
  });

  it("B ne peut pas ajouter d'échéance ni de dépense sur le véhicule de A", async () => {
    await expect(ajouterEcheance(B, vehiculeA)).rejects.toThrow();
    await expect(
      enTantQue(db, B, "insert into public.depenses (vehicule_id, libelle, montant, categorie) values ($1, 'x', 100, 'autre')", [vehiculeA]),
    ).rejects.toThrow();
  });

  it("B ne peut pas déplacer son échéance vers le véhicule de A", async () => {
    const rb = await enTantQue<{ id: string }>(db, B, "insert into public.vehicules (nom, immatriculation) values ('Camion', 'ZZ 9999 RB') returning id");
    const idB = await ajouterEcheance(B, rb.rows[0].id);
    await expect(enTantQue(db, B, "update public.echeances set vehicule_id = $1 where id = $2", [vehiculeA, idB])).rejects.toThrow();
  });
});

describe("vidange au kilométrage", () => {
  it("le type vidange propose 5 000 km et 3 mois", async () => {
    const r = await enTantQue(db, A, "select periodicite_mois, intervalle_km from public.types_echeance where pays = 'BJ' and code = 'vidange'");
    expect(r.rows[0]).toEqual({ periodicite_mois: 3, intervalle_km: 5000 });
  });

  it("au paiement, le prochain km limite = km noté + 5 000 ; relevé et dépense reçoivent le km", async () => {
    const r = await enTantQue<{ id: string }>(
      db, A,
      `insert into public.echeances (vehicule_id, type_code, libelle, date_limite, montant_prevu, periodicite_mois, km_limite, intervalle_km)
       values ($1, 'vidange', 'Vidange', '2027-01-15', 25000, 3, 125000, 5000) returning id`,
      [vehiculeA],
    );
    const s = await enTantQue<{ s: string }>(db, A, "select public.renouveler_echeance($1, '2026-12-10'::date, 25000, null, false, 124600) as s", [r.rows[0].id]);
    const suivante = await enTantQue(db, A, "select date_limite::text as date, km_limite, intervalle_km from public.echeances where id = $1", [s.rows[0].s]);
    expect(suivante.rows[0]).toEqual({ date: "2027-04-15", km_limite: 129600, intervalle_km: 5000 });
    expect((await enTantQue(db, A, "select kilometrage from public.releves_km")).rows).toEqual([{ kilometrage: 124600 }]);
    expect((await enTantQue(db, A, "select kilometrage from public.depenses")).rows).toEqual([{ kilometrage: 124600 }]);
    expect((await enTantQue(db, A, "select km_paiement from public.echeances where id = $1", [r.rows[0].id])).rows).toEqual([{ km_paiement: 124600 }]);
  });

  it("sans km noté, le prochain km limite = ancien km limite + intervalle", async () => {
    const r = await enTantQue<{ id: string }>(
      db, A,
      `insert into public.echeances (vehicule_id, type_code, libelle, date_limite, km_limite, intervalle_km, periodicite_mois)
       values ($1, 'vidange', 'Vidange', '2027-01-15', 125000, 5000, 3) returning id`,
      [vehiculeA],
    );
    const s = await enTantQue<{ s: string }>(db, A, "select public.renouveler_echeance($1, '2026-12-10'::date, null) as s", [r.rows[0].id]);
    expect((await enTantQue(db, A, "select km_limite from public.echeances where id = $1", [s.rows[0].s])).rows).toEqual([{ km_limite: 130000 }]);
  });

  it("refuse un kilométrage négatif", async () => {
    const r = await enTantQue<{ id: string }>(db, A, "insert into public.echeances (vehicule_id, type_code, libelle, date_limite) values ($1, 'vidange', 'Vidange', '2027-01-15') returning id", [vehiculeA]);
    await expect(enTantQue(db, A, "select public.renouveler_echeance($1, '2026-12-10'::date, null, null, false, -1)", [r.rows[0].id])).rejects.toThrow(/kilometrage_invalide/);
  });
});
