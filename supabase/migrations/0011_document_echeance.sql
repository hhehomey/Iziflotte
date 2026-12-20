-- IziFlotte — document joint à une échéance (décision du 20 décembre 2026)
-- Un document du coffre peut être rattaché à une échéance du même véhicule (ex. l'attestation d'assurance).
-- Il reste attaché à l'échéance une fois payée : l'historique des renouvellements garde son justificatif.

alter table public.echeances
  add constraint echeances_id_vehicule unique (id, vehicule_id);

alter table public.documents
  add column echeance_id uuid;

-- Clé composée : l'échéance doit être sur le même véhicule que le document (donc au même propriétaire).
-- Si l'échéance est supprimée, le document reste dans le coffre, simplement détaché.
alter table public.documents
  add constraint documents_echeance_meme_vehicule
  foreign key (echeance_id, vehicule_id) references public.echeances (id, vehicule_id)
  on delete set null (echeance_id);

create index documents_echeance on public.documents (echeance_id) where echeance_id is not null;

grant update (echeance_id) on public.documents to authenticated;
