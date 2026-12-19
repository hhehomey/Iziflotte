-- IziFlotte — tranche 5 : rappel par kilométrage (vidange tous les 5 000 km ou tous les 3 mois, le premier atteint).

-- Intervalle kilométrique par défaut d'un type d'échéance (vidange : 5 000 km).
alter table public.types_echeance
  add column intervalle_km integer check (intervalle_km between 100 and 200000);
update public.types_echeance set intervalle_km = 5000 where pays = 'BJ' and code = 'vidange';

-- Sur l'échéance : le kilométrage à ne pas dépasser, et l'intervalle pour calculer le suivant.
alter table public.echeances
  add column km_limite integer check (km_limite between 0 and 5000000),
  add column intervalle_km integer check (intervalle_km between 100 and 200000),
  add column km_paiement integer check (km_paiement between 0 and 5000000);

grant update (km_limite, intervalle_km) on public.echeances to authenticated;

-- Renouvellement : nouvelle version avec le kilométrage au moment du paiement (facultatif).
-- Prochain km limite = km au paiement + intervalle ; sinon ancien km limite + intervalle.
drop function public.renouveler_echeance(uuid, date, integer, date, boolean);

create function public.renouveler_echeance(
  p_echeance uuid,
  p_date_paiement date,
  p_montant_paye integer,
  p_prochaine_date date default null,
  p_sans_suite boolean default false,
  p_kilometrage integer default null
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
  v_km_suivant integer;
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
  if p_kilometrage is not null and (p_kilometrage < 0 or p_kilometrage > 5000000) then
    raise exception 'kilometrage_invalide';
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
    insert into public.depenses (proprietaire, vehicule_id, date_depense, libelle, montant, categorie, kilometrage)
    values (v_utilisateur, e.vehicule_id, p_date_paiement, e.libelle, p_montant_paye, coalesce(v_categorie, 'autre'), p_kilometrage)
    returning id into v_depense;
  end if;

  -- Le kilométrage noté au paiement alimente aussi le suivi du compteur.
  if p_kilometrage is not null then
    insert into public.releves_km (proprietaire, vehicule_id, kilometrage, releve_le)
    values (v_utilisateur, e.vehicule_id, p_kilometrage, p_date_paiement);
  end if;

  if not p_sans_suite then
    v_date_suivante := coalesce(
      p_prochaine_date,
      case when e.periodicite_mois is not null
           then (e.date_limite + make_interval(months => e.periodicite_mois))::date end
    );
    if e.intervalle_km is not null then
      v_km_suivant := coalesce(p_kilometrage, e.km_limite) + e.intervalle_km;
    end if;
    if v_date_suivante is not null then
      if v_date_suivante < p_date_paiement - 366 or v_date_suivante > p_date_paiement + 3660 then
        raise exception 'prochaine_date_invalide';
      end if;
      insert into public.echeances
        (proprietaire, vehicule_id, type_code, libelle, date_limite, montant_prevu, reference, periodicite_mois, km_limite, intervalle_km)
      values
        (v_utilisateur, e.vehicule_id, e.type_code, e.libelle, v_date_suivante, e.montant_prevu, null, e.periodicite_mois, v_km_suivant, e.intervalle_km)
      returning id into v_suivante;
    end if;
  end if;

  update public.echeances
     set statut = 'cloturee',
         cloturee_le = p_date_paiement,
         montant_paye = p_montant_paye,
         km_paiement = p_kilometrage,
         depense_id = v_depense,
         suivante_id = v_suivante
   where id = e.id;

  return v_suivante;
end;
$$;

revoke execute on function public.renouveler_echeance(uuid, date, integer, date, boolean, integer) from public, anon;
grant execute on function public.renouveler_echeance(uuid, date, integer, date, boolean, integer) to authenticated;
