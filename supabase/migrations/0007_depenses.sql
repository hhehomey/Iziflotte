-- IziFlotte — tranche 4a : saisie libre des dépenses, justificatif photo, préparation de la saisie hors ligne.

-- Libellé et catégorie déjà présents (0004). On ajoute :
--  - justificatif_chemin : photo du reçu, dans le dossier privé de l'utilisateur (seau « photos ») ;
--  - cle_client : identifiant créé sur le téléphone, pour qu'une dépense saisie hors ligne
--    et renvoyée deux fois au retour du réseau ne soit enregistrée qu'une seule fois (tranche 4b).
alter table public.depenses
  add column justificatif_chemin text check (justificatif_chemin ~ '^[0-9a-f-]{36}/[0-9a-zA-Z_.-]{1,80}$'),
  add column cle_client uuid;

alter table public.depenses
  add constraint depenses_justificatif_dans_son_dossier
  check (justificatif_chemin is null or split_part(justificatif_chemin, '/', 1) = proprietaire::text);

create unique index depenses_cle_client_unique on public.depenses (proprietaire, cle_client) where cle_client is not null;

-- Une dépense créée par le paiement d'une échéance se modifie uniquement depuis l'échéance
-- (elle est figée avec elle) : ni modification ni suppression directe.
drop policy "depenses : modification" on public.depenses;
drop policy "depenses : suppression" on public.depenses;

create policy "depenses : modification" on public.depenses
  for update to authenticated
  using (
    (select auth.uid()) = proprietaire
    and not exists (select 1 from public.echeances e where e.depense_id = depenses.id)
  )
  with check (
    (select auth.uid()) = proprietaire
    and exists (select 1 from public.vehicules v where v.id = vehicule_id and v.proprietaire = (select auth.uid()))
  );

create policy "depenses : suppression" on public.depenses
  for delete to authenticated
  using (
    (select auth.uid()) = proprietaire
    and not exists (select 1 from public.echeances e where e.depense_id = depenses.id)
  );

-- La date d'une dépense ne peut pas être dans le futur (au-delà de demain, pour le décalage horaire).
alter table public.depenses
  add constraint depenses_date_passee check (date_depense <= current_date + 1);
