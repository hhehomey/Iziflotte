// Test d'isolation sur la VRAIE base : deux comptes de test ne doivent jamais voir, modifier ni supprimer
// les données ni les fichiers l'un de l'autre. À relancer après chaque nouveau SQL.
// Lancement : GitHub > Actions > « Test d'isolation » > Run workflow (ou npm run test:isolation).
//
// Variables nécessaires (secrets GitHub ou .env.local, jamais dans le dépôt) :
//   NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
//   TEST_A_EMAIL, TEST_A_MDP, TEST_B_EMAIL, TEST_B_MDP  (deux comptes confirmés, réservés aux tests)
//
// Le script crée chez B un jeu de données de test (véhicule, relevé, échéance, dépense, document, photo),
// vérifie que A ne peut rien en faire, puis l'efface. Chaque nouvelle table doit être ajoutée à TABLES.

import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

// table → colonne du propriétaire + modification inoffensive pour tester l'écriture.
const TABLES = {
  comptes: { proprietaire: "id", modification: { pays: "BJ" } },
  vehicules: { proprietaire: "proprietaire", modification: { nom: "test isolation" } },
  releves_km: { proprietaire: "proprietaire", modification: { kilometrage: 1 } },
  echeances: { proprietaire: "proprietaire", modification: { libelle: "test isolation" } },
  depenses: { proprietaire: "proprietaire", modification: { libelle: "test isolation" } },
  alertes_envoyees: { proprietaire: "proprietaire", modification: { palier: "j1" } },
  documents: { proprietaire: "proprietaire", modification: { titre: "test isolation" } },
  rapports_envoyes: { proprietaire: "proprietaire", modification: { mois: "2020-01-01" } },
};

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const manquantes = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "TEST_A_EMAIL", "TEST_A_MDP", "TEST_B_EMAIL", "TEST_B_MDP"].filter(
  (v) => !process.env[v],
);
if (manquantes.length) {
  console.error(`Variables manquantes : ${manquantes.join(", ")}`);
  process.exit(1);
}

async function connecter(email, mdp) {
  const client = createClient(url, cle, { auth: { persistSession: false } });
  const { data, error } = await client.auth.signInWithPassword({ email, password: mdp });
  if (error) throw new Error(`Connexion impossible pour un compte de test : ${error.message}`);
  return { client, id: data.user.id };
}

let echecs = 0;
const verifier = (ok, texte) => {
  console.log(`${ok ? "OK   " : "ÉCHEC"} ${texte}`);
  if (!ok) echecs++;
};
const refuse = (r) => Boolean(r.error) || (Array.isArray(r.data) && r.data.length === 0) || r.data === null;

const a = await connecter(process.env.TEST_A_EMAIL, process.env.TEST_A_MDP);
const b = await connecter(process.env.TEST_B_EMAIL, process.env.TEST_B_MDP);
const anonyme = createClient(url, cle, { auth: { persistSession: false } });
verifier(a.id !== b.id, "les deux comptes de test sont différents");

// --- Jeu de données de B -------------------------------------------------------------------------
const marque = randomUUID().slice(0, 8).toUpperCase();
const nettoyage = [];
const seed = {};
try {
  const v = await b.client.from("vehicules").insert({ nom: "Test isolation", immatriculation: `ISO ${marque}` }).select("id").single();
  if (v.error) throw new Error(`création du véhicule de test : ${v.error.message}`);
  seed.vehicule = v.data.id;
  nettoyage.push(() => b.client.from("vehicules").delete().eq("id", seed.vehicule));

  const r = await b.client.from("releves_km").insert({ vehicule_id: seed.vehicule, kilometrage: 1000, releve_le: "2026-01-01" }).select("id").single();
  if (!r.error) nettoyage.unshift(() => b.client.from("releves_km").delete().eq("id", r.data.id));

  const e = await b.client.from("echeances").insert({ vehicule_id: seed.vehicule, type_code: "assurance", libelle: "Assurance test", date_limite: "2030-01-01" }).select("id").single();
  if (e.error) throw new Error(`création de l'échéance de test : ${e.error.message}`);
  seed.echeance = e.data.id;
  nettoyage.unshift(() => b.client.from("echeances").delete().eq("id", seed.echeance));

  const d = await b.client.from("depenses").insert({ vehicule_id: seed.vehicule, date_depense: "2026-01-01", libelle: "Dépense test", montant: 1000, categorie: "autre" }).select("id").single();
  if (d.error) throw new Error(`création de la dépense de test : ${d.error.message}`);
  seed.depense = d.data.id;
  nettoyage.unshift(() => b.client.from("depenses").delete().eq("id", seed.depense));

  const cheminDoc = `${b.id}/${seed.vehicule}/${randomUUID()}.pdf`;
  const pdf = new Blob(["%PDF-1.4\n% test isolation\n"], { type: "application/pdf" });
  const up = await b.client.storage.from("documents").upload(cheminDoc, pdf, { contentType: "application/pdf" });
  if (up.error) throw new Error(`envoi du fichier de test : ${up.error.message}`);
  seed.cheminDoc = cheminDoc;
  nettoyage.unshift(() => b.client.storage.from("documents").remove([cheminDoc]));
  const doc = await b.client.from("documents").insert({ vehicule_id: seed.vehicule, echeance_id: seed.echeance, categorie: "autre", titre: "Doc test", chemin: cheminDoc, type_mime: "application/pdf", taille: 30 }).select("id").single();
  if (doc.error) throw new Error(`création du document de test : ${doc.error.message}`);
  seed.document = doc.data.id;
  nettoyage.unshift(() => b.client.from("documents").delete().eq("id", seed.document));

  const cheminPhoto = `${b.id}/${randomUUID()}.jpg`;
  const ph = await b.client.storage.from("photos").upload(cheminPhoto, new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], { type: "image/jpeg" }), { contentType: "image/jpeg" });
  if (!ph.error) {
    seed.cheminPhoto = cheminPhoto;
    nettoyage.unshift(() => b.client.storage.from("photos").remove([cheminPhoto]));
  }

  // --- Tables -------------------------------------------------------------------------------------
  for (const [table, { proprietaire: col, modification }] of Object.entries(TABLES)) {
    const lus = await a.client.from(table).select("*");
    verifier(!lus.error, `${table} : A peut lire ses données`);
    verifier((lus.data ?? []).every((l) => l[col] === a.id), `${table} : A ne voit que ses lignes`);
    verifier(refuse(await a.client.from(table).select("*").eq(col, b.id)), `${table} : A ne voit aucune ligne de B`);
    verifier(refuse(await a.client.from(table).update(modification).eq(col, b.id).select()), `${table} : A ne peut pas modifier les lignes de B`);
    verifier(refuse(await a.client.from(table).delete().eq(col, b.id).select()), `${table} : A ne peut pas supprimer les lignes de B`);
    verifier(refuse(await anonyme.from(table).select("*")), `${table} : un visiteur non connecté ne voit rien`);
  }
  const lusParB = await b.client.from("vehicules").select("id").eq("id", seed.vehicule);
  verifier((lusParB.data ?? []).length === 1, "B voit bien son propre véhicule (le test a du sens)");

  // --- Écritures croisées -------------------------------------------------------------------------
  verifier(Boolean((await a.client.from("vehicules").insert({ nom: "piège", immatriculation: `PIEGE ${marque}`, proprietaire: b.id })).error), "A ne peut pas créer un véhicule au nom de B");
  verifier(Boolean((await a.client.from("depenses").insert({ vehicule_id: seed.vehicule, date_depense: "2026-01-01", libelle: "piège", montant: 1, categorie: "autre" })).error), "A ne peut pas ajouter une dépense sur le véhicule de B");
  verifier(Boolean((await a.client.from("echeances").insert({ vehicule_id: seed.vehicule, type_code: "autre", libelle: "piège", date_limite: "2030-01-01" })).error), "A ne peut pas ajouter une échéance sur le véhicule de B");
  verifier(
    Boolean((await a.client.rpc("renouveler_echeance", { p_echeance: seed.echeance, p_date_paiement: "2026-01-01", p_montant_paye: 1, p_prochaine_date: "2031-01-01", p_sans_suite: false, p_kilometrage: null })).error),
    "A ne peut pas renouveler une échéance de B",
  );

  // --- Fichiers -----------------------------------------------------------------------------------
  for (const bucket of ["documents", "photos"]) {
    const liste = await a.client.storage.from(bucket).list(b.id);
    verifier((liste.data ?? []).length === 0, `${bucket} : A ne voit pas le dossier de B`);
    const pieges = await a.client.storage.from(bucket).upload(`${b.id}/piege-${marque}.jpg`, new Blob([new Uint8Array([1])], { type: "image/jpeg" }), { contentType: "image/jpeg" });
    verifier(Boolean(pieges.error), `${bucket} : A ne peut pas déposer dans le dossier de B`);
    const vide = await anonyme.storage.from(bucket).list(b.id);
    verifier((vide.data ?? []).length === 0, `${bucket} : un visiteur non connecté ne voit rien`);
  }
  verifier(Boolean((await a.client.storage.from("documents").createSignedUrl(seed.cheminDoc, 60)).error), "documents : A ne peut pas ouvrir un fichier de B");
  verifier(Boolean((await a.client.storage.from("documents").download(seed.cheminDoc)).error), "documents : A ne peut pas télécharger un fichier de B");
  const supprPar = await a.client.storage.from("documents").remove([seed.cheminDoc]);
  verifier((supprPar.data ?? []).length === 0, "documents : A ne peut pas supprimer un fichier de B");
  verifier(!(await b.client.storage.from("documents").download(seed.cheminDoc)).error, "documents : le fichier de B est toujours là");
  if (seed.cheminPhoto) verifier(Boolean((await a.client.storage.from("photos").createSignedUrl(seed.cheminPhoto, 60)).error), "photos : A ne peut pas ouvrir une photo de B");
  const publique = await fetch(`${url}/storage/v1/object/public/documents/${seed.cheminDoc}`);
  verifier(!publique.ok, "documents : aucun accès public direct");
} catch (e) {
  console.error(`ÉCHEC préparation : ${e.message}`);
  echecs++;
} finally {
  for (const etape of nettoyage) await etape();
}

console.log(echecs ? `\n${echecs} échec(s).` : "\nIsolation vérifiée.");
process.exit(echecs ? 1 : 0);
