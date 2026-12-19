-- IziFlotte — photo du véhicule (demande du 19 décembre 2026)
-- Stockage PRIVÉ « photos » : chaque fichier est rangé dans un dossier au nom de l'utilisateur
-- (<id utilisateur>/<fichier>) ; seul son propriétaire peut le lire, l'ajouter, le remplacer ou le supprimer.
-- Affichage par lien temporaire signé, jamais par lien public.

alter table public.vehicules
  add column photo_chemin text check (photo_chemin ~ '^[0-9a-f-]{36}/[0-9a-zA-Z_.-]{1,80}$');

-- Le chemin d'une photo doit être dans le dossier du propriétaire du véhicule.
alter table public.vehicules
  add constraint vehicules_photo_dans_son_dossier
  check (photo_chemin is null or split_part(photo_chemin, '/', 1) = proprietaire::text);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 2097152, array['image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/webp'];

create policy "photos : lecture de son dossier" on storage.objects
  for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "photos : ajout dans son dossier" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "photos : remplacement dans son dossier" on storage.objects
  for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "photos : suppression dans son dossier" on storage.objects
  for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
