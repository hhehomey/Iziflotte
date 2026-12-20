-- IziFlotte — tranche 10 : rapport mensuel par e-mail au gestionnaire
-- Envoyé une fois par mois (début du mois) : coûts du mois écoulé par véhicule, retards, échéances du mois.
-- Même règle que les alertes : jamais deux fois le même rapport (contrainte unique), historique conservé.

alter table public.comptes
  add column rapport_mensuel boolean not null default true;

grant update (rapport_mensuel) on public.comptes to authenticated;

create table public.rapports_envoyes (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null references auth.users (id) on delete cascade,
  mois date not null check (extract(day from mois) = 1), -- mois couvert par les coûts (1er jour)
  envoye_le timestamptz not null default now(),
  unique (proprietaire, mois)
);

alter table public.rapports_envoyes enable row level security;

create policy "rapports : lecture" on public.rapports_envoyes
  for select to authenticated using ((select auth.uid()) = proprietaire);
revoke insert, update, delete on public.rapports_envoyes from anon, authenticated;
