-- IziFlotte — tranche 6 : alertes par e-mail
-- Une alerte n'est envoyée qu'une fois par palier et par échéance (contrainte unique) ; l'historique est conservé.
-- Les alertes sont écrites uniquement par la tâche quotidienne côté serveur (rôle service), jamais par le navigateur.

alter table public.comptes
  add column alertes_email boolean not null default true;

grant update (alertes_email) on public.comptes to authenticated;

create table public.alertes_envoyees (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null references auth.users (id) on delete cascade,
  echeance_id uuid not null references public.echeances (id) on delete cascade,
  -- j30, j15, j7, j0 (délais avant la date limite), retard, km_bientot, km_retard
  palier text not null check (palier ~ '^(j[0-9]{1,3}|retard|km_bientot|km_retard)$'),
  canal text not null default 'email' check (canal in ('email', 'whatsapp')),
  envoyee_le timestamptz not null default now(),
  unique (echeance_id, palier, canal)
);

create index alertes_envoyees_proprietaire on public.alertes_envoyees (proprietaire, envoyee_le desc);

alter table public.alertes_envoyees enable row level security;

-- Le gestionnaire peut consulter l'historique de ses alertes ; aucune écriture depuis l'application.
create policy "alertes : lecture" on public.alertes_envoyees
  for select to authenticated using ((select auth.uid()) = proprietaire);
revoke insert, update, delete on public.alertes_envoyees from anon, authenticated;
