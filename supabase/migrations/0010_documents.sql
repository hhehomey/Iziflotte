-- IziFlotte — tranche 7 : coffre de documents par véhicule
-- Stockage PRIVÉ « documents » : <id utilisateur>/<id véhicule>/<fichier>. PDF ou photos, 50 Mo maximum.
-- L'envoi se fait depuis le téléphone avec reprise après coupure (protocole TUS) ; ouverture par lien temporaire.

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null default auth.uid() references auth.users (id) on delete cascade,
  vehicule_id uuid not null references public.vehicules (id) on delete restrict,
  categorie text not null check (categorie in ('carte_grise', 'assurance', 'visite_technique', 'recu_taxe', 'facture_entretien', 'autre')),
  titre text not null check (char_length(titre) between 1 and 120),
  chemin text not null unique check (chemin ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.(pdf|jpg|png|webp|heic)$'),
  type_mime text not null check (type_mime in ('application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif')),
  taille integer not null check (taille > 0 and taille <= 52428800),
  date_document date,
  cree_le timestamptz not null default now(),
  -- Le fichier est dans le dossier du propriétaire, sous-dossier du véhicule.
  constraint documents_dans_son_dossier check (split_part(chemin, '/', 1) = proprietaire::text and split_part(chemin, '/', 2) = vehicule_id::text)
);

create index documents_vehicule on public.documents (vehicule_id, categorie, cree_le desc);

alter table public.documents enable row level security;

create policy "documents : lecture" on public.documents
  for select to authenticated using ((select auth.uid()) = proprietaire);

create policy "documents : ajout" on public.documents
  for insert to authenticated
  with check (
    (select auth.uid()) = proprietaire
    and exists (select 1 from public.vehicules v where v.id = vehicule_id and v.proprietaire = (select auth.uid()))
  );

create policy "documents : modification" on public.documents
  for update to authenticated
  using ((select auth.uid()) = proprietaire)
  with check ((select auth.uid()) = proprietaire);

create policy "documents : suppression" on public.documents
  for delete to authenticated using ((select auth.uid()) = proprietaire);

-- Seuls le titre, la catégorie et la date se modifient ; le fichier, le véhicule et la taille sont figés.
revoke update on public.documents from authenticated;
grant update (titre, categorie, date_document) on public.documents to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 52428800,
        array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])
on conflict (id) do update
  set public = false, file_size_limit = 52428800,
      allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

create policy "documents : lecture de son dossier" on storage.objects
  for select to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "documents : ajout dans son dossier" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Pas de remplacement d'un fichier existant : un document se supprime puis s'ajoute à nouveau.

create policy "documents : suppression dans son dossier" on storage.objects
  for delete to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
