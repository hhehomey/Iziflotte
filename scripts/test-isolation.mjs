// Test d'isolation : deux comptes de test ne doivent jamais voir ni modifier les données l'un de l'autre.
// À relancer après chaque nouveau SQL : npm run test:isolation
//
// Variables nécessaires (dans .env.local, jamais dans le dépôt) :
//   NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
//   TEST_A_EMAIL, TEST_A_MDP, TEST_B_EMAIL, TEST_B_MDP  (deux comptes confirmés, réservés aux tests)
//
// Chaque nouvelle table doit être ajoutée à TABLES.

import { createClient } from "@supabase/supabase-js";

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
  if (error) throw new Error(`Connexion impossible pour ${email} : ${error.message}`);
  return { client, id: data.user.id };
}

let echecs = 0;
const verifier = (ok, texte) => {
  console.log(`${ok ? "OK  " : "ÉCHEC"} ${texte}`);
  if (!ok) echecs++;
};

const a = await connecter(process.env.TEST_A_EMAIL, process.env.TEST_A_MDP);
const b = await connecter(process.env.TEST_B_EMAIL, process.env.TEST_B_MDP);
const anonyme = createClient(url, cle, { auth: { persistSession: false } });

for (const [table, { proprietaire: colonneProprietaire, modification }] of Object.entries(TABLES)) {
  const { data: lignesA, error: errA } = await a.client.from(table).select("*");
  verifier(!errA, `${table} : A peut lire ses données`);
  verifier((lignesA ?? []).every((l) => l[colonneProprietaire] === a.id), `${table} : A ne voit que ses lignes`);

  const { data: vuesParA } = await a.client.from(table).select("*").eq(colonneProprietaire, b.id);
  verifier((vuesParA ?? []).length === 0, `${table} : A ne voit aucune ligne de B`);

  const { data: modif } = await a.client.from(table).update(modification).eq(colonneProprietaire, b.id).select();
  verifier((modif ?? []).length === 0, `${table} : A ne peut pas modifier les lignes de B`);

  const { data: suppr } = await a.client.from(table).delete().eq(colonneProprietaire, b.id).select();
  verifier((suppr ?? []).length === 0, `${table} : A ne peut pas supprimer les lignes de B`);

  const { data: vuesAnonyme } = await anonyme.from(table).select("*");
  verifier((vuesAnonyme ?? []).length === 0, `${table} : un visiteur non connecté ne voit rien`);
}

console.log(echecs ? `\n${echecs} échec(s).` : "\nIsolation vérifiée.");
process.exit(echecs ? 1 : 0);
