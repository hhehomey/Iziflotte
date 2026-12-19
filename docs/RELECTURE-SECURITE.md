# Relecture sécurité — IziFlotte

À tenir à jour à chaque tranche. Relecture complète obligatoire avant le pilote (tranche 11).

## Tranche 0 — socle (19 décembre 2026)
- **Clés** : seule la clé publique `anon` est utilisée par l'application (navigateur et serveur). Aucune clé `service_role` dans le code. `.env*` ignorés par Git.
- **Sessions** : le middleware rafraîchit la session et vérifie l'utilisateur avec `getUser()` (vérification côté Supabase), jamais `getSession()` côté serveur. Toute page hors connexion/inscription/mot de passe oublié/liens e-mail redirige vers `/connexion` sans session. La mise en page de l'application revérifie l'utilisateur.
- **Liens e-mail** (`/auth/confirmer`) : types acceptés limités (`signup`, `email`, `recovery`, `email_change`) ; redirection uniquement vers un chemin interne (refus de `//…` et des adresses externes). Les liens sont construits à partir de `NEXT_PUBLIC_SITE_URL`, jamais de l'en-tête Host.
- **Énumération des comptes** : « mot de passe oublié » répond la même chose que l'adresse existe ou non ; connexion : message unique « e-mail ou mot de passe incorrect ».
- **Base** : table `comptes` avec RLS activée ; lecture et modification de sa seule ligne ; pas d'insert ni de delete par le client. Fonction du déclencheur en `security definer` avec `search_path` vide et droit d'exécution retiré aux rôles publics.
- **Dépendances** : Next.js 15.5 (correctifs de sécurité de 2025 inclus), supabase-js à jour. Reste un avertissement `postcss` interne à Next.js, utilisé seulement à la compilation.

## À vérifier quand Supabase sera créé
- [ ] `npm run test:isolation` vert.
- [ ] Confirmation d'e-mail activée, modèles d'e-mail pointant vers `/auth/confirmer`.
- [ ] URL de redirection limitées à `app.iziflotte.com` et `localhost`.

## Tranche 1 — véhicules (19 décembre 2026)
- **Tables** `vehicules` et `releves_km` : RLS activée, lecture, ajout, modification et suppression limitées au propriétaire. Un relevé ne peut être ajouté que sur un véhicule dont on est propriétaire (vérifié dans la politique, pas seulement par la colonne `proprietaire`).
- **Propriétaire immuable** : un déclencheur remet `proprietaire` et `cree_le` à leur valeur d'origine à chaque modification.
- **Formule** : colonne `comptes.formule` (`gratuit` ou `pilote`). Le gestionnaire ne peut modifier que `pays` et `delais_alerte` (droits par colonne) : il ne peut pas s'attribuer la formule pilote.
- **Limite gratuite** (1 véhicule actif) : déclencheur `security definer` à `search_path` vide, verrou par compte contre les ajouts simultanés, appliqué à l'ajout et au désarchivage.
- **Vue** `vehicules_kilometrage` en `security_invoker` : elle respecte la RLS de l'appelant.
- **Tests** : `tests/base/` rejoue toutes les migrations sur un Postgres embarqué qui imite Supabase (rôles, `auth.uid()`) et vérifie isolation, limite, formule et propriétaire (12 tests). `npm run test:isolation` couvre aussi les nouvelles tables sur le vrai projet.
