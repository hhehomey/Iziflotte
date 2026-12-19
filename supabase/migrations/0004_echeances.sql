-- IziFlotte — tranche 2 : échéances, renouvellement et dépenses créées automatiquement
-- Règles : RLS sur chaque table ; montants FCFA en entiers ; un véhicule avec échéances ou dépenses
-- ne peut plus être supprimé (on delete restrict) ; une échéance payée crée sa dépense une seule fois.

-- 1. Types d'échéance par pays (référence, lecture seule pour les gestionnaires) ----------------
create table public.types_echeance (
  pays text not null,
  code text not null,
  libelle text not null,
  periodicite_mois smallint check (periodicite_mois between 1 and 120),
  categorie_depense text not null check (categorie_depense in ('carburant', 'entretien', 'reparation', 'assurance', 'taxes', 'autre')),
  ordre smallint not null default 0,
  aide text,
  primary key (pays, code)
);

alter table public.types_echeance enable row level security;
create policy "types_echeance : lecture" on public.types_echeance for select to authenticated using (true);
revoke insert, update, delete on public.types_echeance from anon, authenticated;

-- Valeurs par défaut du Bénin. Les périodicités sont des propositions modifiables sur chaque échéance.
insert into public.types_echeance (pays, code, libelle, periodicite_mois, categorie_depense, ordre, aide) values
  ('BJ', 'assurance', 'Assurance', 12, 'assurance', 1, 'Date de fin de validité de l''attestation d''assurance.'),
  ('BJ', 'tvm', 'Taxe sur les véhicules à moteur (TVM)', 12, 'taxes', 2, 'Annuelle. La date limite est fixée chaque année par les Impôts. À payer avant la visite technique.'),
  ('BJ', 'visite_technique', 'Visite technique', 12, 'entretien', 3, 'Date de fin de validité du certificat de visite technique (souvent plus fréquente pour le transport public).'),
  ('BJ', 'vidange', 'Vidange et entretien', 6, 'entretien', 4, 'Rappel par date. Le rappel au kilométrage arrive bientôt.'),
  ('BJ', 'autre', 'Autre échéance', null, 'autre', 9, 'Carte de transport, permis, contrat de location…');

-- 2. Dépenses (la saisie libre arrive à la tranche 4 ; ici, celles créées par les échéances) -----
create table public.depenses (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null default auth.uid() references auth.users (id) on delete cascade,
  vehicule_id uuid not null references public.vehicules (id) on delete restrict,
  date_depense date not null default current_date,
  libelle text not null check (char_length(libelle) between 1 and 120),
  montant integer not null check (montant > 0 and montant <= 2000000000),
  categorie text not null check (categorie in ('carburant', 'entretien', 'reparation', 'assurance', 'taxes', 'autre')),
  kilometrage integer check (kilometrage between 0 and 5000000),
  cree_le timestamptz not null default now()
);

create index depenses_vehicule on public.depenses (vehicule_id, date_depense desc);
create index depenses_proprietaire on public.depenses (proprietaire, date_depense desc);

alter table public.depenses enable row level security;
create policy "depenses : lecture" on public.depenses
  for select to authenticated using ((select auth.uid()) = proprietaire);
create policy "depenses : ajout" on public.depenses
  for insert to authenticated
  with check (
    (select auth.uid()) = proprietaire
    and exists (select 1 from public.vehicules v where v.id = vehicule_id and v.proprietaire = (select auth.uid()))
  );
create policy "depenses : modification" on public.depenses
  for update to authenticated
  using ((select auth.uid()) = proprietaire)
  with check (
    (select auth.uid()) = proprietaire
    and exists (select 1 from public.vehicules v where v.id = vehicule_id and v.proprietaire = (select auth.uid()))
  );
create policy "depenses : suppression" on public.depenses
  for delete to authenticated using ((select auth.uid()) = proprietaire);

-- 3. Échéances ---------------------------------------------------------------------------------
create table public.echeances (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null default auth.uid() references auth.users (id) on delete cascade,
  vehicule_id uuid not null references public.vehicules (id) on delete restrict,
  type_code text not null check (type_code ~ '^[a-z_]{2,30}$'),
  libelle text not null check (char_length(libelle) between 1 and 80),
  date_limite date not null,
  montant_prevu integer check (montant_prevu >= 0 and montant_prevu <= 2000000000),
  reference text check (char_length(reference) <= 60),
  periodicite_mois smallint check (periodicite_mois between 1 and 120),
  statut text not null default 'ouverte' check (statut in ('ouverte', 'cloturee')),
  -- Renseignés à la clôture (payée ou renouvelée) :
  cloturee_le date,
  montant_paye integer check (montant_paye >= 0 and montant_paye <= 2000000000),
  depense_id uuid unique references public.depenses (id) on delete set null,
  suivante_id uuid references public.echeances (id) on delete set null,
  cree_le timestamptz not null default now(),
  check ((statut = 'ouverte') = (cloturee_le is null))
);

create index echeances_ouvertes on public.echeances (proprietaire, date_limite) where statut = 'ouverte';
create index echeances_vehicule on public.echeances (vehicule_id, date_limite desc);

alter table public.echeances enable row level security;
create policy "echeances : lecture" on public.echeances
  for select to authenticated using ((select auth.uid()) = proprietaire);
create policy "echeances : ajout" on public.echeances
  for insert to authenticated
  with check (
    (select auth.uid()) = proprietaire
    and statut = 'ouverte'
    and exists (select 1 from public.vehicules v where v.id = vehicule_id and v.proprietaire = (select auth.uid()))
  );
-- Modification possible tant que l'échéance est ouverte ; la clôture passe par renouveler_echeance().
create policy "echeances : modification" on public.echeances
  for update to authenticated
  using ((select auth.uid()) = proprietaire and statut = 'ouverte')
  with check (
    (select auth.uid()) = proprietaire
    and statut = 'ouverte'
    and exists (select 1 from public.vehicules v where v.id = vehicule_id and v.proprietaire = (select auth.uid()))
  );
-- Suppression d'une échéance ouverte seulement (une échéance payée reste dans l'historique).
create policy "echeances : suppression" on public.echeances
  for delete to authenticated using ((select auth.uid()) = proprietaire and statut = 'ouverte');

-- Le client ne peut jamais écrire lui-même les champs de clôture.
revoke update on public.echeances from authenticated;
grant update (vehicule_id, type_code, libelle, date_limite, montant_prevu, reference, periodicite_mois)
  on public.echeances to authenticated;

-- 4. Payer ou renouveler une échéance, en une seule transaction ---------------------------------
-- Clôt l'échéance, crée la dépense (si un montant est payé) une seule fois, et crée l'échéance
-- suivante (date donnée, sinon date limite + périodicité). Renvoie l'identifiant de la suivante.
-- security definer : seule cette fonction écrit les champs de clôture (le client n'a pas ce droit).
-- Elle ne travaille donc QUE sur une échéance appartenant à auth.uid(), vérifié ci-dessous.
create function public.renouveler_echeance(
  p_echeance uuid,
  p_date_paiement date,
  p_montant_paye integer,
  p_prochaine_date date default null,
  p_sans_suite boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_utilisateur uuid := auth.uid();
  e public.echeances;
  v_categorie text;
  v_depense uuid;
  v_suivante uuid;
  v_date_suivante date;
begin
  if v_utilisateur is null then
    raise exception 'non_connecte';
  end if;
  if p_montant_paye is not null and p_montant_paye < 0 then
    raise exception 'montant_invalide';
  end if;
  if p_date_paiement is null or p_date_paiement > current_date + 1 then
    raise exception 'date_paiement_invalide';
  end if;

  select * into e
    from public.echeances
   where id = p_echeance and proprietaire = v_utilisateur
   for update;
  if not found then
    raise exception 'echeance_introuvable';
  end if;
  if e.statut <> 'ouverte' then
    raise exception 'echeance_deja_cloturee';
  end if;

  select t.categorie_depense into v_categorie
    from public.types_echeance t
    join public.comptes c on c.pays = t.pays
   where c.id = v_utilisateur and t.code = e.type_code;

  if coalesce(p_montant_paye, 0) > 0 then
    insert into public.depenses (proprietaire, vehicule_id, date_depense, libelle, montant, categorie)
    values (v_utilisateur, e.vehicule_id, p_date_paiement, e.libelle, p_montant_paye, coalesce(v_categorie, 'autre'))
    returning id into v_depense;
  end if;

  if not p_sans_suite then
    v_date_suivante := coalesce(
      p_prochaine_date,
      case when e.periodicite_mois is not null
           then (e.date_limite + make_interval(months => e.periodicite_mois))::date end
    );
    if v_date_suivante is not null then
      if v_date_suivante < p_date_paiement - 366 or v_date_suivante > p_date_paiement + 3660 then
        raise exception 'prochaine_date_invalide';
      end if;
      insert into public.echeances
        (proprietaire, vehicule_id, type_code, libelle, date_limite, montant_prevu, reference, periodicite_mois)
      values
        (v_utilisateur, e.vehicule_id, e.type_code, e.libelle, v_date_suivante, e.montant_prevu, null, e.periodicite_mois)
      returning id into v_suivante;
    end if;
  end if;

  update public.echeances
     set statut = 'cloturee',
         cloturee_le = p_date_paiement,
         montant_paye = p_montant_paye,
         depense_id = v_depense,
         suivante_id = v_suivante
   where id = e.id;

  return v_suivante;
end;
$$;

revoke execute on function public.renouveler_echeance(uuid, date, integer, date, boolean) from public, anon;
grant execute on function public.renouveler_echeance(uuid, date, integer, date, boolean) to authenticated;

-- Le propriétaire et la date de création d'une échéance ne changent jamais.
create function public.echeances_avant_modification()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.proprietaire := old.proprietaire;
  new.cree_le := old.cree_le;
  return new;
end;
$$;

create trigger echeances_modification
  before update on public.echeances
  for each row execute function public.echeances_avant_modification();

-- Le propriétaire d'une dépense ne change jamais.
create function public.depenses_avant_modification()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.proprietaire := old.proprietaire;
  new.cree_le := old.cree_le;
  return new;
end;
$$;

create trigger depenses_modification
  before update on public.depenses
  for each row execute function public.depenses_avant_modification();
