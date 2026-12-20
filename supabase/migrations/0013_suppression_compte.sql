-- IziFlotte — suppression du compte par le gestionnaire (droit à l'effacement)
-- Efface toutes les données de l'utilisateur connecté, dans l'ordre imposé par les liens entre tables.
-- Les fichiers (photos, documents) sont effacés par l'application avant l'appel ; le compte de connexion
-- est supprimé ensuite côté serveur. Seul l'utilisateur lui-même peut l'appeler, pour lui-même.

create function public.supprimer_mes_donnees()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_utilisateur uuid := auth.uid();
begin
  if v_utilisateur is null then
    raise exception 'non_connecte';
  end if;
  delete from public.documents where proprietaire = v_utilisateur;
  delete from public.alertes_envoyees where proprietaire = v_utilisateur;
  delete from public.rapports_envoyes where proprietaire = v_utilisateur;
  delete from public.echeances where proprietaire = v_utilisateur;
  delete from public.depenses where proprietaire = v_utilisateur;
  delete from public.releves_km where proprietaire = v_utilisateur;
  delete from public.vehicules where proprietaire = v_utilisateur;
end;
$$;

revoke all on function public.supprimer_mes_donnees() from public, anon;
grant execute on function public.supprimer_mes_donnees() to authenticated;
