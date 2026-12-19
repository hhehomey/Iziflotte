-- IziFlotte — décision du 19 décembre 2026 : pendant le pilote gratuit, aucun compte n'est limité.
-- Les nouveaux comptes reçoivent la formule « pilote » (sans limite de véhicules).
-- Après le pilote : remettre le défaut à 'gratuit' (1 véhicule) dans une nouvelle migration.

alter table public.comptes alter column formule set default 'pilote';

update public.comptes set formule = 'pilote' where formule = 'gratuit';
