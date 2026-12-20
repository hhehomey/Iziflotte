# IziFlotte — plan de construction du MVP

Règle (comme IziChantier) : **une tranche à la fois**, livrable et testée avant la suivante. Chaque tranche se termine par : tests automatiques verts, `npm run test:isolation` relancé si du SQL a changé, déploiement sur app.iziflotte.com, vérification sur un téléphone d'entrée de gamme.

Référence produit : `CLAUDE.md`. Toute décision non couverte : poser la question.

## Tranche 0 — Socle (faite le 19 décembre 2026)
- Projet Next.js (App Router) en PWA, Supabase (base, Auth, Storage), Vercel, dépôt GitHub.
- Domaine : app.iziflotte.com (DNS chez Hostinger), e-mails depuis `ne-pas-repondre@iziflotte.com` avec SPF et DKIM.
- Charte : Plus Jakarta Sans, couleurs et logo IziFlotte, favicon, icônes, image de partage, manifeste PWA.
- Navigation : Accueil, Véhicules, Échéances, Dépenses, Documents (barre du bas sur mobile, barre latérale sur bureau).
- Compte : inscription e-mail + mot de passe, confirmation par lien, connexion, « mot de passe oublié ».
- Sécurité : RLS sur toutes les tables, test d'isolation entre deux comptes, `docs/RELECTURE-SECURITE.md` créé.
- **Terminé quand** : un nouvel utilisateur crée son compte depuis son téléphone et ne voit qu'un espace vide à son nom.

## Tranche 1 — Véhicules (faite et validée en ligne le 19 décembre 2026)
- Créer, modifier, archiver un véhicule (nom, immatriculation, marque, modèle, année, carburant, statut).
- Relevés de kilométrage datés.
- Un véhicule avec échéances ou dépenses ne se supprime pas, il s'archive.
- Palier gratuit : 1 véhicule actif, limite appliquée **dans la base** (pas seulement à l'écran).
- **Tests** : limite du palier, archivage, isolation.

## Tranche 2 — Échéances (faite et validée en ligne le 19 décembre 2026)
- Types par pays, valeurs par défaut du Bénin (assurance, taxes, visite technique, entretien, autre).
- Échéance : type, date limite, montant prévu en FCFA (entier, facultatif), référence, document joint.
- Statuts calculés : à jour, à venir (fenêtre d'alerte), en retard. Toujours écrits en toutes lettres.
- « Payée / renouvelée » : fonction SQL en une transaction qui clôt l'échéance, enregistre la date et le montant réellement payé, crée la dépense correspondante **une seule fois**, et crée l'échéance suivante à la bonne périodicité.
- Historique des renouvellements conservé.
- **Tests** : calcul des statuts aux limites (veille, jour même, lendemain), périodicité, pas de double dépense.

## Tranche 3 — Fiche véhicule (faite et validée en ligne le 19 décembre 2026)
- Une page : échéances et statuts, dernier et prochain entretien, coût cumulé, historique des renouvellements, documents.

## Tranche 4 — Dépenses (4a saisie, reçu et coûts ; 4b hors ligne : faites et validées en ligne le 19 décembre 2026)
- Saisie : date, libellé, montant FCFA, catégorie (carburant, entretien, réparation, assurance, taxes, autre), véhicule, kilométrage, photo du justificatif (compressée avant envoi).
- Saisie hors ligne (mécanisme d'IziChantier : page statique, IndexedDB, envoi au retour du réseau sans doublon).
- Coût total par véhicule sur une période ; coût moyen au kilomètre quand le kilométrage le permet.
- **Tests** : coût total, coût par kilomètre, dépenses hors ligne sans doublon.

## Tranche 5 — Entretien et vidange (faite et validée en ligne le 19 décembre 2026)
- Rappel par date **et** par kilométrage, le premier atteint déclenche.
- Estimation du kilométrage entre deux relevés (usage moyen), toujours signalée comme estimation.
- **Tests** : déclenchement par date, par kilomètres, estimation.

## Tranche 6 — Alertes par e-mail (codée le 20 décembre 2026, à mettre en service : migration 0009, Resend, variables Vercel)
- Tâche planifiée quotidienne (Supabase cron ou Vercel cron), côté serveur.
- Délais par défaut : 30, 15 et 7 jours, le jour même, puis en retard ; modifiables par le gestionnaire.
- Une alerte par délai et par échéance, jamais deux ; historique des envois.
- **Tests** : calcul des dates d'envoi, non-doublon, isolation (un e-mail ne contient jamais les données d'un autre compte).
- Fait : un seul e-mail récapitulatif par gestionnaire et par jour (7 h, heure du Bénin, Vercel Cron), page Réglages (délais au choix, arrêt des e-mails, dernières alertes envoyées), alerte vidange à moins de 500 km puis au dépassement.

## Tranche 7 — Coffre de documents (codée le 20 décembre 2026, à mettre en service : migration 0010)
- Catégories : carte grise, assurance, visite technique, reçus de taxes, factures d'entretien, autres.
- PDF ou photos, 50 Mo maximum, stockage privé, envoi avec reprise après coupure (TUS), ouverture par lien temporaire.
- Fait : page Documents (par catégorie, filtre par véhicule), ajout avec barre de progression et reprise automatique, photos lourdes réduites à 2000 px dans le téléphone, section Documents sur la fiche véhicule, suppression confirmée.
- Fait aussi (décision du 20 décembre 2026) : document joint à une échéance (« Justificatif » : nouvel envoi ou document déjà rangé), conservé après le renouvellement ; « justificatif joint » dans l'historique de la fiche véhicule. Migration 0011.

## Tranche 8 — Tableau de bord et prévision de trésorerie (codée le 20 décembre 2026)
- Échéances en retard et à venir, coût du mois, véhicules à surveiller.
- Prévision à 30, 60 et 90 jours : somme des montants prévus non payés ; retards comptés à part ; « montant inconnu » signalé, jamais compté pour zéro.
- **Tests** : bornes des périodes, retards, montants inconnus.
- Fait : accueil avec retards, à venir, dépensé ce mois-ci, argent à prévoir (global et par véhicule), véhicules à surveiller (panne, retards, échéances proches) ; « Argent à prévoir » aussi sur la fiche véhicule.

## Tranche 9 — Export CSV des dépenses (codée le 20 décembre 2026)
- Période choisie ; colonnes date, véhicule, immatriculation, catégorie, libellé, montant FCFA ; point-virgule, UTF-8 avec BOM.
- **Tests** : contenu et encodage, isolation.
- Fait : bouton « Télécharger pour Excel (CSV) » sur la page Dépenses (période et véhicule choisis), dates au format JJ/MM/AAAA, protection contre les formules, nouvelle période « L'an dernier » ; total de la liste désormais exact au-delà de 500 dépenses.

## Tranche 10 — Rapport mensuel (codée le 20 décembre 2026, à mettre en service : migration 0012)
- E-mail au gestionnaire : échéances du mois à venir, retards, coûts du mois par véhicule. Même règle de non-doublon.
- Fait : envoyé avec la tâche quotidienne du 1er au 3 du mois (rattrapage si une exécution manque), une fois par mois ; dépenses du mois écoulé par véhicule, retards, total à payer dans le mois (montants inconnus signalés) ; activable ou non dans Réglages.

## Tranche 11 — Avant le pilote (relecture faite le 20 décembre 2026 ; test d'isolation sur la vraie base à lancer)
- Relecture sécurité complète (auth, fichiers, argent, alertes), test d'isolation, test sur téléphone d'entrée de gamme en connexion lente.
- Page de présentation sur iziflotte.com (faite le 20 décembre 2026) ; recrutement des premiers gérants au Bénin.
- Fait : suppression du compte par le gestionnaire, en-têtes de sécurité, contrôle d'origine sur l'envoi hors ligne, test d'isolation renforcé (fichiers compris) lancé depuis GitHub Actions, tests automatiques à chaque envoi sur GitHub, mentions légales et politique de confidentialité sur la vitrine (lien à l'inscription).
- Reste : compléter les mentions légales, déclaration APDP, conditions d'utilisation du pilote.
