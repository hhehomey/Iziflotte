# Mise en route d'IziFlotte

Tout se fait dans un navigateur, y compris sur téléphone.

## 1. Supabase (base de données et comptes)
1. supabase.com > New project : nom `iziflotte`, région **eu-west-3 (Paris)** ou la plus proche, mot de passe de base fort (à garder dans un gestionnaire de mots de passe).
2. SQL Editor : coller et exécuter, **dans l'ordre**, chaque fichier de `supabase/migrations/` (`0001_socle.sql`, puis `0002_vehicules.sql`, etc.). Chaque fichier ne s'exécute qu'une seule fois. `0006_photos_vehicules.sql` crée aussi le stockage privé « photos » (visible ensuite dans Storage).
3. Authentication > Sign In / Providers > Email : « Confirm email » activé. Mot de passe : 8 caractères minimum.
4. Authentication > URL Configuration :
   - Site URL : `https://app.iziflotte.com`
   - Redirect URLs : `https://app.iziflotte.com/**` et `http://localhost:3000/**`
5. Authentication > Emails > Templates (en français) :
   - **Confirm signup** : lien `{{ .SiteURL }}/auth/confirmer?token_hash={{ .TokenHash }}&type=email`
   - **Reset password** : lien `{{ .SiteURL }}/auth/confirmer?token_hash={{ .TokenHash }}&type=recovery`
6. Project Settings > API : copier `Project URL` et la clé `anon public`. **Ne jamais copier la clé `service_role` dans l'application ni dans une conversation.**

## 2. Vercel (hébergement)
1. vercel.com > Add New > Project > importer le dépôt GitHub `iziflotte`.
2. Environment Variables : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL=https://app.iziflotte.com`.
3. Deploy.
4. Settings > Domains : ajouter `app.iziflotte.com`. Vercel indique un enregistrement CNAME.

## 3. Hostinger (DNS)
1. Domaines > iziflotte.com > DNS : ajouter le CNAME `app` donné par Vercel.
2. E-mails (`ne-pas-repondre@iziflotte.com`) : à configurer à la tranche 6 (alertes), avec SPF et DKIM, puis brancher l'envoi SMTP dans Supabase > Authentication > SMTP Settings pour que les e-mails de confirmation partent de cette adresse.

## 4. Test d'isolation
Créer deux comptes de test confirmés, renseigner `.env.local` (voir `.env.example`), puis `npm run test:isolation`.

## 5. Formules
Pendant le pilote, tous les comptes sont en formule `pilote` (sans limite), depuis `0003_pilote_sans_limite.sql`.
Après le pilote, la formule `gratuit` (1 véhicule actif) redeviendra la formule par défaut. Pour donner alors la formule pilote à un gérant, dans SQL Editor :

```sql
update public.comptes set formule = 'pilote'
where id = (select id from auth.users where email = 'adresse@du-gerant.com');
```

## 6. Page vitrine sur iziflotte.com
La même application sert la vitrine : le domaine racine `iziflotte.com` (et `www`) affiche `/vitrine` ; toute autre adresse sur ce domaine renvoie vers `app.iziflotte.com`.
1. Vercel > Settings > Domains : ajouter `iziflotte.com` et `www.iziflotte.com` (fait : `iziflotte.com` redirige vers `www.iziflotte.com`, l'adresse officielle).
2. Hostinger > DNS : remplacer l'enregistrement **A `@`** (`2.57.91.91`) par la valeur donnée par Vercel, et ajouter le **CNAME `www`** indiqué par Vercel.
3. Adresse `contact@iziflotte.com` : à créer (boîte e-mail ou redirection vers votre adresse personnelle) avant de publier la vitrine.

## 7. Alertes par e-mail (Resend)
1. **Supabase > SQL Editor** : exécuter `supabase/migrations/0009_alertes.sql`.
2. **Resend** (compte existant possible) : Domains > Add Domain > `iziflotte.com`, région Irlande. Ajouter chez Hostinger les lignes DNS affichées (elles visent le sous-domaine `send` et `resend._domainkey` : aucun conflit avec la boîte `contact@`). Attendre « Verified ».
3. **Resend > API Keys** : créer une clé « IziFlotte », droit *Sending access*, domaine `iziflotte.com`.
4. **Vercel > Settings > Environment Variables** (Production), sans jamais les partager :
   - `RESEND_API_KEY` : la clé Resend ;
   - `SUPABASE_SERVICE_ROLE_KEY` : Supabase > Project Settings > API Keys > clé *secret* (ou `service_role`) ;
   - `CRON_SECRET` : une longue phrase inventée (au moins 16 caractères, par exemple 40 lettres et chiffres au hasard).
   Puis redéployer.
5. La tâche tourne chaque jour à **7 h (heure du Bénin)**, déclarée dans `vercel.json`. Vercel > Settings > Cron Jobs permet de la lancer à la main (« Run ») pour tester.

## 8. Coffre de documents
1. **Supabase > SQL Editor** : exécuter `supabase/migrations/0010_documents.sql` (crée la table et le stockage privé « documents »).
2. **Supabase > Storage > Settings** : vérifier que la limite globale de taille de fichier est d'au moins **50 MB** (c'est le maximum de l'offre gratuite).
3. Rien à régler dans Vercel : les fichiers partent directement du téléphone vers Supabase, avec reprise après coupure.
4. Puis exécuter `supabase/migrations/0011_document_echeance.sql` (document joint à une échéance).

## 9. Rapport mensuel
1. **Supabase > SQL Editor** : exécuter `supabase/migrations/0012_rapport_mensuel.sql`.
2. Rien d'autre : le rapport part avec la tâche quotidienne des alertes, du 1er au 3 du mois (une seule fois par mois), avec la même clé Resend.

## 10. Avant le pilote
1. **Supabase > SQL Editor** : exécuter `supabase/migrations/0013_suppression_compte.sql`.
2. **Deux comptes de test** : créer deux comptes sur app.iziflotte.com avec deux adresses e-mail à vous, réservées aux tests, et confirmer les deux.
3. **GitHub > dépôt Iziflotte > Settings > Secrets and variables > Actions > New repository secret**, six secrets :
   `SUPABASE_URL`, `SUPABASE_ANON_KEY` (la clé publique `sb_publishable_…`), `TEST_A_EMAIL`, `TEST_A_MDP`, `TEST_B_EMAIL`, `TEST_B_MDP`.
4. **GitHub > Actions > « Test d'isolation (vraie base) » > Run workflow**. Toutes les lignes doivent être « OK ».
5. Réglages Supabase listés dans `docs/RELECTURE-SECURITE.md` (tranche 11).
