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
