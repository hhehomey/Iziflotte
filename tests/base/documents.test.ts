import { beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { creerBase, creerUtilisateur, enTantQue } from "./supabase-simule";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const F = "11111111-1111-4111-8111-111111111111";
let db: PGlite;
let vA: string;
let vB: string;

const ajouter = (qui: string, vehicule: string, chemin: string, extra = "") =>
  enTantQue(db, qui, `insert into public.documents (vehicule_id, categorie, titre, chemin, type_mime, taille) values ($1, 'carte_grise', 'Carte grise', $2, 'application/pdf', 120000) ${extra}`, [vehicule, chemin]);

beforeEach(async () => {
  db = await creerBase();
  await creerUtilisateur(db, A);
  await creerUtilisateur(db, B);
  vA = (await enTantQue<{ id: string }>(db, A, "insert into public.vehicules (nom, immatriculation) values ('Hilux', 'AB 1234 RB') returning id")).rows[0].id;
  vB = (await enTantQue<{ id: string }>(db, B, "insert into public.vehicules (nom, immatriculation) values ('Corolla', 'BC 5678 RB') returning id")).rows[0].id;
});

describe("coffre de documents", () => {
  it("stockage « documents » privé, 50 Mo, PDF et photos", async () => {
    const r = await db.query<{ public: boolean; taille: number; allowed_mime_types: string[] }>("select public, file_size_limit::int as taille, allowed_mime_types from storage.buckets where id = 'documents'");
    expect(r.rows[0].public).toBe(false);
    expect(r.rows[0].taille).toBe(52428800);
    expect(r.rows[0].allowed_mime_types).toContain("application/pdf");
  });

  it("un document est rangé dans le dossier de son propriétaire et de son véhicule", async () => {
    await ajouter(A, vA, `${A}/${vA}/${F}.pdf`);
    await expect(ajouter(A, vA, `${B}/${vA}/${F}.pdf`)).rejects.toThrow(); // dossier d'un autre compte
    await expect(ajouter(A, vA, `${A}/${vB}/${F}.pdf`)).rejects.toThrow(); // sous-dossier d'un autre véhicule
    await expect(ajouter(A, vA, `${A}/${vA}/../../x.pdf`)).rejects.toThrow(); // chemin piégé
    await expect(ajouter(A, vB, `${A}/${vB}/${F}.pdf`)).rejects.toThrow(); // véhicule d'un autre compte
  });

  it("isolation : un autre compte ne voit, ne modifie ni ne supprime rien", async () => {
    await ajouter(A, vA, `${A}/${vA}/${F}.pdf`);
    expect((await enTantQue(db, B, "select * from public.documents")).rows).toHaveLength(0);
    expect((await enTantQue(db, null, "select * from public.documents")).rows).toHaveLength(0);
    expect((await enTantQue(db, B, "update public.documents set titre = 'piratage' returning id")).rows).toHaveLength(0);
    expect((await enTantQue(db, B, "delete from public.documents returning id")).rows).toHaveLength(0);
    expect((await enTantQue(db, A, "select titre from public.documents")).rows).toEqual([{ titre: "Carte grise" }]);
  });

  it("seuls titre, catégorie et date se modifient", async () => {
    await ajouter(A, vA, `${A}/${vA}/${F}.pdf`);
    await enTantQue(db, A, "update public.documents set titre = 'Carte grise 2026', categorie = 'autre'");
    await expect(enTantQue(db, A, "update public.documents set chemin = $1", [`${A}/${vA}/22222222-2222-4222-8222-222222222222.pdf`])).rejects.toThrow();
    await expect(enTantQue(db, A, "update public.documents set taille = 1")).rejects.toThrow();
  });

  it("refuse un fichier trop lourd ou d'un type non prévu", async () => {
    await expect(enTantQue(db, A, "insert into public.documents (vehicule_id, categorie, titre, chemin, type_mime, taille) values ($1, 'autre', 'x', $2, 'application/pdf', 60000000)", [vA, `${A}/${vA}/${F}.pdf`])).rejects.toThrow();
    await expect(enTantQue(db, A, "insert into public.documents (vehicule_id, categorie, titre, chemin, type_mime, taille) values ($1, 'autre', 'x', $2, 'text/html', 100)", [vA, `${A}/${vA}/${F}.pdf`])).rejects.toThrow();
  });

  it("un véhicule avec documents ne se supprime pas (il s'archive)", async () => {
    await ajouter(A, vA, `${A}/${vA}/${F}.pdf`);
    await expect(enTantQue(db, A, "delete from public.vehicules where id = $1", [vA])).rejects.toThrow();
  });

  it("fichiers : chacun dépose, lit et supprime seulement dans son dossier, sans remplacement", async () => {
    await enTantQue(db, A, "insert into storage.objects (bucket_id, name) values ('documents', $1)", [`${A}/${vA}/${F}.pdf`]);
    await expect(enTantQue(db, B, "insert into storage.objects (bucket_id, name) values ('documents', $1)", [`${A}/${vA}/x.pdf`])).rejects.toThrow();
    expect((await enTantQue(db, B, "select name from storage.objects where bucket_id = 'documents'")).rows).toHaveLength(0);
    expect((await enTantQue(db, A, "update storage.objects set name = name returning name")).rows).toHaveLength(0);
    expect((await enTantQue(db, B, "delete from storage.objects returning name")).rows).toHaveLength(0);
    expect((await enTantQue(db, A, "delete from storage.objects returning name")).rows).toHaveLength(1);
  });
});

describe("document joint à une échéance", () => {
  const G = "33333333-3333-4333-8333-333333333333";
  const echeance = async (qui: string, vehicule: string) =>
    (await enTantQue<{ id: string }>(db, qui, "insert into public.echeances (vehicule_id, type_code, libelle, date_limite) values ($1, 'assurance', 'Assurance', '2027-01-31') returning id", [vehicule])).rows[0].id;

  it("se rattache à une échéance du même véhicule, jamais d'un autre", async () => {
    const eA = await echeance(A, vA);
    const eB = await echeance(B, vB);
    const vA2 = (await enTantQue<{ id: string }>(db, A, "insert into public.vehicules (nom, immatriculation) values ('Rav4', 'CD 9012 RB') returning id")).rows[0].id;
    const eA2 = await echeance(A, vA2);
    await ajouter(A, vA, `${A}/${vA}/${F}.pdf`, "returning id");
    await enTantQue(db, A, "update public.documents set echeance_id = $1", [eA]);
    await expect(enTantQue(db, A, "update public.documents set echeance_id = $1", [eB])).rejects.toThrow(); // échéance d'un autre compte
    await expect(enTantQue(db, A, "update public.documents set echeance_id = $1", [eA2])).rejects.toThrow(); // autre véhicule
    await enTantQue(db, A, "update public.documents set echeance_id = null");
  });

  it("supprimer l'échéance détache le document sans le supprimer", async () => {
    const eA = await echeance(A, vA);
    await enTantQue(db, A, `insert into public.documents (vehicule_id, echeance_id, categorie, titre, chemin, type_mime, taille) values ($1, $2, 'assurance', 'Attestation', $3, 'application/pdf', 1000)`, [vA, eA, `${A}/${vA}/${G}.pdf`]);
    await enTantQue(db, A, "delete from public.echeances where id = $1", [eA]);
    expect((await enTantQue(db, A, "select echeance_id, vehicule_id from public.documents")).rows).toEqual([{ echeance_id: null, vehicule_id: vA }]);
  });

  it("une échéance avec document ne change pas de véhicule", async () => {
    const eA = await echeance(A, vA);
    const vA2 = (await enTantQue<{ id: string }>(db, A, "insert into public.vehicules (nom, immatriculation) values ('Rav4', 'CD 9012 RB') returning id")).rows[0].id;
    await enTantQue(db, A, `insert into public.documents (vehicule_id, echeance_id, categorie, titre, chemin, type_mime, taille) values ($1, $2, 'assurance', 'Attestation', $3, 'application/pdf', 1000)`, [vA, eA, `${A}/${vA}/${G}.pdf`]);
    await expect(enTantQue(db, A, "update public.echeances set vehicule_id = $1 where id = $2", [vA2, eA])).rejects.toThrow();
  });
});
