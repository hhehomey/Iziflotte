// Postgres embarqué (PGlite) qui imite ce que Supabase fournit : schéma auth, auth.uid(), rôles anon et authenticated.
// Permet de tester les migrations, la RLS et les déclencheurs sans projet Supabase.
import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const SOCLE_SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  grant usage on schema public to anon, authenticated;
  alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;

  -- Imitation minimale du stockage Supabase (schéma storage, RLS activée comme sur Supabase).
  create schema storage;
  create table storage.buckets (
    id text primary key, name text not null, public boolean default false,
    file_size_limit bigint, allowed_mime_types text[]
  );
  create table storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text references storage.buckets (id),
    name text not null,
    owner uuid default auth.uid()
  );
  create function storage.foldername(name text) returns text[] language sql immutable as $$
    select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1]
  $$;
  alter table storage.objects enable row level security;
  grant usage on schema storage to anon, authenticated;
  grant select, insert, update, delete on storage.objects to anon, authenticated;
  grant select on storage.buckets to anon, authenticated;
  grant execute on function storage.foldername(text) to anon, authenticated;
`;

export async function creerBase() {
  const db = new PGlite();
  await db.exec(SOCLE_SUPABASE);
  const dossier = path.resolve(__dirname, "../../supabase/migrations");
  for (const fichier of readdirSync(dossier).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(path.join(dossier, fichier), "utf8"));
  }
  return db;
}

export async function creerUtilisateur(db: PGlite, id: string) {
  await db.query("insert into auth.users (id, email) values ($1, $2)", [id, `${id}@test.local`]);
}

// Exécute une requête comme l'utilisateur connecté `id` (null = visiteur anonyme), RLS comprise.
export async function enTantQue<T = Record<string, unknown>>(
  db: PGlite,
  id: string | null,
  sql: string,
  params: unknown[] = [],
) {
  return db.transaction(async (tx) => {
    await tx.query(`set local role ${id ? "authenticated" : "anon"}`);
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [id ?? ""]);
    return tx.query<T>(sql, params);
  });
}
