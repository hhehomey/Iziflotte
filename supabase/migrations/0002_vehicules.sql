-- IziFlotte — tranche 1 : véhicules et relevés de kilométrage
-- RLS sur chaque table. Palier gratuit : 1 véhicule non archivé, limite appliquée dans la base.

-- 1. Formule du compte -------------------------------------------------------
-- gratuit : 1 véhicule ; pilote : pilote gratuit PME, sans limite (attribuée à la main par l'équipe).
alter table public.comptes
  add column formule text not null default 'gratuit' check (formule in ('gratuit', 'pilote'));

-- Le gestionnaire peut modifier ses réglages, jamais sa formule.
revoke update on public.comptes from authenticated;
grant update (pays, delais_alerte) on public.comptes to authenticated;

-- 2. Véhicules ---------------------------------------------------------------
create table public.vehicules (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nom text not null check (char_length(nom) between 1 and 60),
  immatriculation text not null check (immatriculation ~ '^[A-Z0-9][A-Z0-9 -]{2,14}[A-Z0-9]$'),
  marque text check (char_length(marque) <= 40),
  modele text check (char_length(modele) <= 40),
  annee smallint check (annee between 1950 and 2100),
  carburant text check (carburant in ('essence', 'diesel', 'hybride', 'electrique', 'gpl', 'autre')),
  statut text not null default 'en_service' check (statut in ('en_service', 'en_panne', 'vendu')),
  archive_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);

create index vehicules_proprietaire on public.vehicules (proprietaire);

-- Une immatriculation n'apparaît qu'une fois parmi les véhicules actifs d'un compte.
create unique index vehicules_immatriculation_unique
  on public.vehicules (proprietaire, (replace(replace(immatriculation, ' ', ''), '-', '')))
  where archive_le is null;

alter table public.vehicules enable row level security;

create policy "vehicules : lecture" on public.vehicules
  for select to authenticated using ((select auth.uid()) = proprietaire);
create policy "vehicules : ajout" on public.vehicules
  for insert to authenticated with check ((select auth.uid()) = proprietaire);
create policy "vehicules : modification" on public.vehicules
  for update to authenticated
  using ((select auth.uid()) = proprietaire)
  with check ((select auth.uid()) = proprietaire);
-- Suppression possible seulement sans historique : les tables des tranches suivantes
-- (échéances, dépenses) référencent les véhicules avec « on delete restrict ».
create policy "vehicules : suppression" on public.vehicules
  for delete to authenticated using ((select auth.uid()) = proprietaire);

-- 3. Limite de la formule gratuite --------------------------------------------
create function public.verifier_limite_vehicules()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_formule text;
  v_actifs integer;
begin
  -- Seuls l'ajout d'un véhicule actif et le désarchivage comptent.
  if new.archive_le is not null then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.archive_le is null then
    return new;
  end if;

  -- Verrou par compte : deux ajouts simultanés ne peuvent pas dépasser la limite.
  perform pg_advisory_xact_lock(hashtextextended(new.proprietaire::text, 0));

  select formule into v_formule from public.comptes where id = new.proprietaire;
  if coalesce(v_formule, 'gratuit') = 'gratuit' then
    select count(*) into v_actifs
      from public.vehicules
     where proprietaire = new.proprietaire
       and archive_le is null
       and id <> new.id;
    if v_actifs >= 1 then
      raise exception 'limite_formule_gratuite'
        using hint = 'La formule gratuite est limitée à 1 véhicule actif.';
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.verifier_limite_vehicules() from public, anon, authenticated;

create trigger vehicules_limite_formule
  before insert or update of archive_le on public.vehicules
  for each row execute function public.verifier_limite_vehicules();

-- Le propriétaire et la date de création ne changent jamais ; la date de modification se met à jour seule.
create function public.vehicules_avant_modification()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.proprietaire := old.proprietaire;
  new.cree_le := old.cree_le;
  new.modifie_le := now();
  return new;
end;
$$;

create trigger vehicules_modification
  before update on public.vehicules
  for each row execute function public.vehicules_avant_modification();

-- 4. Relevés de kilométrage ----------------------------------------------------
create table public.releves_km (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null default auth.uid() references auth.users (id) on delete cascade,
  vehicule_id uuid not null references public.vehicules (id) on delete cascade,
  kilometrage integer not null check (kilometrage between 0 and 5000000),
  releve_le date not null default current_date check (releve_le <= current_date + 1),
  cree_le timestamptz not null default now()
);

create index releves_km_vehicule on public.releves_km (vehicule_id, releve_le desc, cree_le desc);

alter table public.releves_km enable row level security;

create policy "releves_km : lecture" on public.releves_km
  for select to authenticated using ((select auth.uid()) = proprietaire);
-- On ne peut ajouter un relevé que sur l'un de ses propres véhicules.
create policy "releves_km : ajout" on public.releves_km
  for insert to authenticated
  with check (
    (select auth.uid()) = proprietaire
    and exists (
      select 1 from public.vehicules v
       where v.id = vehicule_id and v.proprietaire = (select auth.uid())
    )
  );
create policy "releves_km : suppression" on public.releves_km
  for delete to authenticated using ((select auth.uid()) = proprietaire);
-- Pas de modification : un relevé faux se supprime et se ressaisit (historique simple).

-- Dernier kilométrage connu de chaque véhicule (respecte la RLS de l'appelant).
create view public.vehicules_kilometrage
with (security_invoker = true)
as
select distinct on (r.vehicule_id)
  r.vehicule_id, r.kilometrage, r.releve_le
from public.releves_km r
order by r.vehicule_id, r.releve_le desc, r.cree_le desc;
