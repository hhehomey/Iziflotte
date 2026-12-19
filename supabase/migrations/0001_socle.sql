-- IziFlotte — tranche 0 : socle
-- Une ligne de paramètres par compte. RLS activée : chacun ne voit et ne modifie que la sienne.

create table public.comptes (
  id uuid primary key references auth.users (id) on delete cascade,
  pays text not null default 'BJ' check (pays in ('BJ', 'BF', 'CI', 'ML', 'NE', 'SN', 'TG')),
  -- Délais d'alerte en jours avant l'échéance (0 = le jour même).
  delais_alerte smallint[] not null default '{30,15,7,0}'
    check (array_length(delais_alerte, 1) between 1 and 6
           and 0 <= all (delais_alerte) and 365 >= all (delais_alerte)),
  cree_le timestamptz not null default now()
);

alter table public.comptes enable row level security;

create policy "comptes : lecture de son compte"
  on public.comptes for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "comptes : modification de son compte"
  on public.comptes for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Pas de politique insert ni delete : la ligne est créée par le déclencheur ci-dessous
-- et supprimée avec le compte (on delete cascade).

create function public.creer_compte_apres_inscription()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.comptes (id) values (new.id);
  return new;
end;
$$;

revoke execute on function public.creer_compte_apres_inscription() from public, anon, authenticated;

create trigger apres_inscription
  after insert on auth.users
  for each row execute function public.creer_compte_apres_inscription();
