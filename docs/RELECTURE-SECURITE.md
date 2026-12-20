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

## Tranche 2 — échéances (19 décembre 2026)
- **Tables** `echeances` et `depenses` : RLS activée ; ajout et modification seulement sur ses propres véhicules (vérifié dans la politique) ; propriétaire et date de création immuables (déclencheurs).
- **Historique protégé** : une échéance clôturée ne peut plus être modifiée ni supprimée (politiques limitées à `statut = 'ouverte'`). Le client n'a le droit d'écrire que les champs de saisie (droits par colonne) : `statut`, `cloturee_le`, `montant_paye`, `depense_id`, `suivante_id` lui sont interdits.
- **`renouveler_echeance()`** : `security definer`, `search_path` vide. Elle ne lit l'échéance qu'avec `proprietaire = auth.uid()` et verrouille la ligne (`for update`) : pas de double clôture, donc pas de double dépense. Toutes les lignes créées (dépense, échéance suivante) reçoivent `auth.uid()` comme propriétaire. Refuse les visiteurs non connectés, les montants négatifs et les paiements datés dans le futur. Droit d'exécution retiré à `public` et `anon`.
- **`types_echeance`** : lecture seule pour les comptes ; aucune écriture possible depuis l'application.
- **Suppression d'un véhicule** : impossible dès qu'il a une échéance ou une dépense (`on delete restrict`).
- **Tests** : 18 tests de base sur les échéances (renouvellement, fins de mois, double clôture, historique, isolation entre comptes et visiteur anonyme), en plus des 13 sur les véhicules.

## Photo du véhicule (19 décembre 2026)
- **Stockage** `photos` **privé** (jamais public), limité à 2 Mo et aux types `image/jpeg` et `image/webp`.
- **Politiques** sur `storage.objects` : lecture, ajout, remplacement et suppression seulement dans le dossier `<id utilisateur>/`.
- **Base** : `vehicules.photo_chemin` doit avoir la forme `<uuid>/<nom>` et commencer par l'identifiant du propriétaire du véhicule (contrainte) : impossible de pointer vers la photo d'un autre compte ou vers un chemin piégé.
- **Envoi** : compression dans le navigateur ; le serveur revérifie type et taille, construit lui-même le chemin à partir de l'utilisateur connecté (jamais à partir d'une saisie), et supprime l'ancienne photo au remplacement.
- **Affichage** : liens signés valables une heure, créés côté serveur à chaque affichage.
- **Tests** : 3 tests de base (seau privé, dossiers étanches entre comptes et visiteur anonyme, contrainte de chemin) ; compression vérifiée dans Chromium.

## Tranche 4a — dépenses (19 décembre 2026)
- **`depenses`** : ajout seulement sur ses propres véhicules ; date jamais dans le futur ; montant entier strictement positif.
- **Dépense issue d'une échéance payée** : figée (modification et suppression refusées par la RLS), elle se consulte depuis l'échéance.
- **Justificatif** : photo compressée dans le téléphone, rangée dans le dossier privé de l'utilisateur ; chemin construit côté serveur ; contrainte « dossier du propriétaire » dans la base ; ancienne photo supprimée au remplacement ; photo envoyée supprimée si l'enregistrement échoue.
- **Doublons** : `cle_client` créée dans le navigateur, unique par compte (index partiel) : un double envoi n'enregistre qu'une dépense. Prépare la saisie hors ligne (tranche 4b).
- **Tests** : 6 tests de base (dépense libre, refus des valeurs invalides, doublon, dépense figée, justificatif, isolation) et 6 tests de calcul (périodes, total, coût au kilomètre sans chiffre inventé).

## Tranche 4b — dépenses sans réseau (19 décembre 2026)
- **Service worker** (`public/sw.js`, version = commit du déploiement) : ne garde que la page `/hors-ligne/depense` (sans aucune donnée serveur), le logo, les icônes et les fichiers `/_next/static/`. Les pages de l'application (données privées) ne sont **jamais** gardées : réseau d'abord, page hors ligne seulement si le réseau échoue.
- **Dans le téléphone** : la liste des véhicules actifs (id, nom, immatriculation) en `localStorage`, rattachée à l'utilisateur ; les dépenses en attente (et la photo du reçu compressée) dans IndexedDB. Seules les dépenses du même utilisateur sont envoyées.
- **`/api/depenses-hors-ligne`** : vérifie la session (401 sinon, jamais de redirection), revalide toute la saisie, s'appuie sur la RLS (un véhicule d'un autre compte est refusé) et sur `cle_client` (une dépense renvoyée est reconnue et non doublée).
- **Déconnexion** : la liste des véhicules gardée dans le téléphone est effacée.
- **Vérification** : `scripts/verifier-hors-ligne.mjs` (Chromium) : coupure du serveur, ouverture de la page hors ligne, dépense gardée, retour du réseau, envoi automatique unique.

## Tranche 5 — rappel au kilométrage (19 décembre 2026)
- **`echeances`** : `km_limite`, `intervalle_km` modifiables par le gestionnaire (droits par colonne) ; `km_paiement` écrit seulement par `renouveler_echeance()`.
- **`renouveler_echeance()`** (nouvelle version, paramètre `p_kilometrage` facultatif) : mêmes garanties que la précédente (propriétaire vérifié, verrou, pas de double clôture) ; refuse un kilométrage hors bornes ; le relevé et la dépense créés reçoivent le kilométrage et appartiennent à `auth.uid()`. L'ancienne signature est supprimée.
- **Calcul** : l'estimation du compteur n'est faite qu'avec au moins deux relevés couvrant une semaine dans les 6 derniers mois ; elle est toujours affichée comme estimation (« environ »). Testé (13 tests).

## Tranche 6 — alertes par e-mail (20 décembre 2026)
- **`alertes_envoyees`** : RLS activée ; le gestionnaire lit seulement son historique ; aucune écriture depuis l'application (insert, update, delete retirés à `anon` et `authenticated`). Contrainte unique (échéance, palier, canal) : jamais deux fois la même alerte.
- **`comptes.alertes_email`** : modifiable par le gestionnaire (droit par colonne, comme `delais_alerte`) ; `formule` reste interdite.
- **Tâche `/api/taches/alertes`** : refuse tout appel sans `Authorization: Bearer <CRON_SECRET>` (comparaison à temps constant ; refus si le secret est absent ou trop court). Elle utilise la clé service (contourne la RLS) via `src/lib/supabase/service.ts`, protégé par `server-only` : **chaque requête filtre explicitement par propriétaire** ; un e-mail ne contient que les échéances de son destinataire (testé). E-mail envoyé seulement à une adresse confirmée.
- **Doublons** : réservation en base avant l'envoi (upsert qui ignore les lignes existantes : deux exécutions simultanées n'envoient qu'un e-mail), libérée si Resend échoue ; clé d'idempotence Resend par compte et par jour.
- **Contenu de l'e-mail** : textes saisis échappés (pas d'injection HTML) ; lien pour changer les délais ou arrêter les e-mails.
- **Journaux** : seulement des nombres (comptes, e-mails, alertes, échecs), aucune donnée personnelle.
- **Secrets** : `RESEND_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET` en variables d'environnement Vercel uniquement, jamais préfixées `NEXT_PUBLIC_`.
- **Tests** : 4 tests de base (non-doublon, lecture seule, isolation, réglages), 9 sur le calcul des alertes, 5 sur la tâche (un e-mail par compte, relance sans doublon, exécutions simultanées, échec d'envoi, vidange estimée).
- **Test d'isolation** (`scripts/test-isolation.mjs`) : à relancer après la migration 0009.

## Tranche 7 — coffre de documents (20 décembre 2026)
- **Stockage `documents` privé**, 50 Mo, types limités (PDF, JPEG, PNG, WebP, HEIC). Politiques sur `storage.objects` : lecture, ajout et suppression seulement dans le dossier `<id utilisateur>/` ; **aucun remplacement** d'un fichier existant (pas de politique de mise à jour, `x-upsert: false`).
- **Envoi** : directement du téléphone vers Supabase (protocole TUS, morceaux de 6 Mo) avec la session de l'utilisateur et la clé publique ; les règles du stockage s'appliquent. Chemin `<utilisateur>/<véhicule>/<uuid>.<ext>` construit à partir d'identifiants, jamais d'un nom de fichier saisi.
- **Enregistrement** (`enregistrerDocument`) : vérifie que le chemin est dans le dossier de l'utilisateur connecté et du véhicule, lit **la taille et le type réels dans le stockage** (pas ceux annoncés par le navigateur), supprime le fichier s'il est refusé ou si l'enregistrement échoue.
- **Table `documents`** : RLS ; ajout seulement sur ses propres véhicules ; contrainte « fichier dans le dossier du propriétaire et du véhicule » ; seuls titre, catégorie et date se modifient (droits par colonne) ; un véhicule avec documents ne se supprime pas.
- **Ouverture** : `/documents/<id>/ouvrir` vérifie l'accès par la RLS puis redirige vers un lien signé de **2 minutes**, créé au clic (`no-store`, `no-referrer`).
- **Suppression** : la ligne puis le fichier.
- **Tests** : 7 tests de base (stockage privé, dossiers, chemins piégés, véhicule d'un autre compte, isolation, droits par colonne, taille et type), 4 tests de calcul ; reprise après coupure vérifiée contre un serveur TUS local (connexion coupée au milieu d'un envoi de 14 Mo : reprise et fichier complet).
- **Test d'isolation** : table `documents` ajoutée au script ; à relancer après la migration 0010.

## Document joint à une échéance et tableau de bord (20 décembre 2026)
- **`documents.echeance_id`** : clé étrangère composée (échéance, véhicule) vers `echeances (id, vehicule_id)` : un document ne peut être joint qu'à une échéance **du même véhicule**, donc du même propriétaire (le véhicule d'un document est figé et vérifié à l'ajout). Suppression de l'échéance : le document reste, détaché. Une échéance avec document ne peut pas changer de véhicule (message clair).
- **`enregistrerDocument`** vérifie en plus, avec la RLS, que l'échéance demandée appartient à l'utilisateur et au véhicule choisi.
- **Tableau de bord** : lectures seulement, sous RLS ; échéances des véhicules archivés exclues. Calculs d'argent en entiers (refus d'un montant non entier), testés : prévision par véhicule (bornes, retards à part, montants inconnus jamais comptés pour zéro, somme égale à la prévision globale), coût du mois.
- **Tests** : 3 tests de base (même véhicule, autre compte, détachement à la suppression, changement de véhicule bloqué), 5 tests de calcul.

## Tranche 9 — export CSV des dépenses (20 décembre 2026)
- **`/depenses/export`** : réservé à l'utilisateur connecté (401 sinon) ; lecture sous RLS, donc seulement ses dépenses ; filtre véhicule accepté seulement s'il a la forme d'un identifiant.
- **Injection de formules** dans Excel neutralisée : toute cellule texte commençant par `=`, `+`, `-`, `@`, tabulation ou retour chariot est préfixée d'une apostrophe ; guillemets et points-virgules échappés.
- **Montants** : entiers FCFA, refus d'un montant non entier (test). Toutes les lignes exportées (pages de 1 000), pas de troncature.
- **Liste des dépenses** : le total ne dépend plus de la limite d'affichage (avant : 500 lignes maximum, total faux au-delà) ; 200 lignes affichées, total et export complets.
- `cache-control: private, no-store` sur le fichier.
- **Tests** : 8 tests (BOM, séparateur, format des dates et montants, guillemets, retours à la ligne, injection, export vide, période « l'an dernier »).

## Tranche 10 — rapport mensuel (20 décembre 2026)
- **`rapports_envoyes`** : RLS, lecture de son seul historique, aucune écriture depuis l'application ; contrainte unique (propriétaire, mois) et mois toujours au 1er du mois.
- **`comptes.rapport_mensuel`** : modifiable par le gestionnaire (droit par colonne).
- **Envoi** : dans la tâche quotidienne protégée par `CRON_SECRET` ; chaque requête du client service filtre par propriétaire ; réservation avant l'envoi, libérée en cas d'échec ; clé d'idempotence Resend par compte et par mois ; envoi seulement à une adresse confirmée et aux comptes qui ont au moins un véhicule actif.
- **Contenu** : textes échappés ; montants entiers (refus d'un montant non entier) ; montants inconnus signalés, jamais comptés pour zéro.
- **Tests** : 3 tests de base, 7 tests de calcul et d'envoi (période du 1er au 3, années bissextiles, tri, retards, mois suivant exclu, échappement, non-doublon, échec d'envoi).

## Tranche 11 — relecture complète avant le pilote (20 décembre 2026)

### Relu et corrigé dans le code
- **Auth** : `getUser()` côté serveur partout (jamais `getSession()` pour décider d'un accès) ; mot de passe de 8 caractères minimum ; lien de confirmation : redirection limitée aux pages du site (pas de `//autre-site`) ; middleware : toute page hors liste publique exige une connexion.
- **Suppression du compte** (nouveau, Réglages > Mon compte) : mot de passe redemandé + « SUPPRIMER » ; fichiers effacés dans le seul dossier de l'utilisateur, puis `supprimer_mes_donnees()` (security definer, `search_path` vide, limité à `auth.uid()`, refusée sans connexion ; testée : efface tout chez A, rien chez B, y compris les dépenses figées), puis compte de connexion supprimé avec la clé service (serveur uniquement).
- **En-têtes de sécurité** sur toutes les réponses : `frame-ancestors 'none'` + `X-Frame-Options: DENY` (pas d'affichage dans un cadre), `nosniff`, `Referrer-Policy`, `Permissions-Policy` (caméra pour ce site seulement), HSTS 2 ans, `X-Powered-By` retiré.
- **Envoi des dépenses hors ligne** (`/api/depenses-hors-ligne`) : refus de tout envoi venant d'une autre origine (contrôle `Origin`), en plus des cookies `SameSite=Lax`.
- **Service worker** : ne met en cache que la page hors ligne et les fichiers statiques versionnés ; jamais une page de données ni un document. La file hors ligne et les véhicules mémorisés sont effacés à la déconnexion.
- **Clés** : seules `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (publique) et `NEXT_PUBLIC_SITE_URL` arrivent dans le navigateur. `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `CRON_SECRET` : serveur uniquement ; le client service est protégé par `server-only` et n'est utilisé que par la tâche quotidienne et la suppression de compte.
- **Argent** : entiers FCFA partout, refus des montants non entiers dans les calculs, total des dépenses exact sans limite de lignes, prévision sans « zéro silencieux ».

### Test d'isolation sur la vraie base (renforcé)
`scripts/test-isolation.mjs` crée maintenant chez B un véhicule, un relevé, une échéance, une dépense, un document et une photo, puis vérifie que A ne peut ni les lire, ni les modifier, ni les supprimer, ni écrire sur le véhicule de B, ni renouveler son échéance, ni lister, déposer, ouvrir, télécharger ou supprimer ses fichiers, et qu'aucun fichier n'est accessible publiquement ; puis il efface ce jeu de données. Lancement : **GitHub > Actions > « Test d'isolation (vraie base) » > Run workflow** (aussi automatique chaque lundi et après chaque nouvelle migration).

### À régler dans Supabase (par le gestionnaire du projet)
- Authentication > Sign In / Providers > Email : **Confirm email** activé ; longueur minimale du mot de passe **8**.
- Authentication > URL Configuration : Site URL `https://app.iziflotte.com`, Redirect URLs `https://app.iziflotte.com/**` uniquement.
- Storage : buckets `photos` et `documents` **non publics** (vérifié par le test d'isolation).
- Project Settings > API Keys : la clé *secret* n'est copiée que dans Vercel.

### Reste à faire avant d'ouvrir à de vrais gérants
- Compléter les mentions légales (siège, immatriculation, capital, directeur de la publication) dans `src/lib/editeur.ts`.
- Déclaration du traitement auprès de l'APDP (Bénin) et conformité RGPD (éditeur établi en France) : à faire valider par un juriste.
- Conditions d'utilisation du pilote (gratuité, responsabilité sur les rappels).
