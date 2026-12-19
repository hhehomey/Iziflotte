# IziFlotte — contexte projet

Tagline provisoire : « Votre flotte, toujours en règle. »

SaaS de suivi de flotte de véhicules pour les PME de l'espace UEMOA (5 à 50 véhicules), avec un palier gratuit pour les particuliers (1 véhicule). Il rappelle les échéances à ne pas manquer : assurance, taxes, visite technique, entretien et vidange. Pilote gratuit, recrutement d'abord au **Bénin**. Les règles des autres pays de l'UEMOA (taxes, périodicité de la visite technique, noms des documents) sont à vérifier avec les premiers utilisateurs avant ouverture.

## Utilisateur cible
- **Un seul utilisateur au MVP : le gestionnaire de flotte** (gérant de PME ou responsable du parc). C'est lui qui saisit, décide et reçoit les alertes. Tous les textes (écrans, guides, e-mails, messages) s'adressent à lui.
- Les particuliers sont la porte d'entrée gratuite : même produit, limité à 1 véhicule.
- Voitures et utilitaires uniquement au MVP ; motos-taxis (zémidjans) étudiés en V2.
- Chauffeurs et utilisateurs à droits limités (lecture seule ou modification) : **hors MVP**.
- Langage simple, sans jargon, exemples locaux. Français uniquement.

## Stack (identique à IziChantier)
- Next.js (App Router) en PWA, **mobile d'abord mais responsive bureau dès le MVP** (même code).
- Supabase : PostgreSQL, Auth, Storage. Hébergement Vercel. Dépôt GitHub.
- Pas d'app native, pas de backend sur mesure. Peu de pièces, services managés.
- Tâche planifiée quotidienne (Supabase cron ou Vercel cron) pour calculer et envoyer les alertes.
- Domaine : **iziflotte.com acheté le 27 octobre 2026**. L'application vivra sur **app.iziflotte.com** ; le domaine racine est réservé à une future page de présentation. E-mails envoyés depuis `ne-pas-repondre@iziflotte.com`.

## Périmètre MVP (pilote gratuit)
Compte (e-mail + mot de passe, e-mail confirmé par lien, « mot de passe oublié »), liste de véhicules, **fiche véhicule**, échéances par véhicule (assurance, taxes, visite technique, entretien/vidange) avec **historique des renouvellements**, alertes, coffre de documents par véhicule, dépenses, coût total par véhicule, **prévision de trésorerie à 30/60/90 jours**, **export CSV des dépenses**, rapport mensuel au dirigeant, dashboard.

Positionnement : au lancement, IziFlotte se vend sur **« zéro oubli »** (échéances, documents, alertes). Le pilotage financier et technique de la flotte vient ensuite et justifiera l'abonnement PME. Trois piliers : ne rien oublier, tout maîtriser, tout anticiper. Le MVP reste serré : chaque ajout retarde le test par de vrais gérants.

**Hors MVP, ne pas construire** : tout ce qui figure dans la feuille de route V1.5 / V2 ci-dessous, ainsi que : abonnement et paiement intégré, GPS et boîtiers OBD, OCR (scan de carte grise ou d'attestation), annuaire de garages et d'assureurs, application native, utilisateurs multiples et rôles, chauffeurs, multi-pays au-delà du Bénin, export avancé (PDF mis en page, rapports personnalisés).

## Feuille de route après le MVP (décision du 19 décembre 2026)
- **V1.5** (selon les retours du pilote) : calendrier des échéances ; budget mensuel par véhicule avec signalement des dépassements ; comparateur et classement des véhicules les plus coûteux ; alertes WhatsApp ; exports Excel et PDF ; abonnement et paiement (mobile money, carte).
- **V2** : motos-taxis (zémidjans) ; score de santé du véhicule (note sur 100, après plusieurs mois de données) ; checklist de contrôle journalier (avec les chauffeurs) ; suivi des pneus, de la batterie et des pièces remplacées ; prix et litres de carburant ; valeur de revente estimative ; partage d'un document par lien temporaire (à relire côté sécurité) ; détection automatique des dépenses inhabituelles ; utilisateurs multiples ; GPS/OBD éventuellement.
- **Plus tard** : **carnet automobile transmissible** à l'acheteur lors d'une revente (acquisition, entretiens, réparations, dépenses, échéances, kilométrage). Règle impérative : distinguer les données **déclarées par le propriétaire** des interventions **vérifiées par un garage partenaire** ; ne jamais présenter une donnée non vérifiée comme certifiée.

## Alertes
- Canal du pilote : **e-mail** (gratuit, pas de validation externe).
- **WhatsApp** : canal validé sur le principe, mais l'API WhatsApp Business impose des modèles de messages validés par Meta et une facturation par conversation. À activer dès que les modèles sont approuvés, sans bloquer le lancement. **Décidé le 19 décembre 2026 : le pilote démarre avec l'e-mail seul.**
- Délais par défaut avant échéance : 30, 15 et 7 jours, puis le jour même et en cas de retard. Modifiables par le gestionnaire.
- Une alerte n'est envoyée qu'une fois par délai et par échéance (pas de doublon) ; l'historique des envois est conservé.

## Règles métier
- **Argent** : montants FCFA stockés en **entiers** (pas de centimes). Jamais de flottants. Partout, les montants s'écrivent avec « FCFA » en toutes lettres, jamais « F ».
- **Véhicule** : nom ou surnom, immatriculation, marque, modèle, année, type de carburant, kilométrage actuel (avec date de saisie), statut (en service, en panne, vendu), **photo facultative** (décision du 19 décembre 2026 : à la création ou à la modification ; compressée dans le téléphone à 1280 px en JPEG avant l'envoi ; stockage privé « photos », dossier par utilisateur, affichage par lien signé d'une heure). Un véhicule avec échéances ou dépenses ne peut pas être supprimé, seulement archivé (l'historique reste tracé).
- **Échéance** : type (assurance, taxe, visite technique, entretien, autre), date limite, montant prévu optionnel en FCFA, référence ou numéro de police optionnel, document joint optionnel. Les types sont **configurables par pays** (valeurs par défaut du Bénin), car les taxes et la périodicité changent d'un pays à l'autre.
- **Statut d'une échéance** : à jour, à venir (dans la fenêtre d'alerte), en retard (date dépassée). « Payée » ou « renouvelée » la clôt et crée la suivante à la bonne périodicité, avec date et montant réellement payé.
- **Entretien et vidange** : rappel par **date et par kilométrage** (le premier atteint). En saisie manuelle, le kilométrage est demandé à chaque entretien, plein ou dépense ; une estimation à partir de l'usage moyen est proposée entre deux saisies, clairement signalée comme estimation.
- **Dépenses** : date, libellé, montant, catégorie (carburant, entretien, réparation, assurance, taxes, autre), véhicule rattaché, justificatif photo optionnel. Les échéances payées créent automatiquement la dépense correspondante (une seule fois).
- **Coût total par véhicule** : somme des dépenses rattachées sur la période choisie ; coût moyen par kilomètre affiché quand le kilométrage le permet.
- **Historique des renouvellements** : une échéance payée ou renouvelée n'est jamais effacée ; la fiche véhicule liste les anciennes assurances, taxes et visites (date, montant réellement payé, document).
- **Fiche véhicule** : une seule page avec les échéances et leur statut, le dernier entretien, le prochain (date ou kilométrage), le coût cumulé et les documents. Pas de note de santé au MVP.
- **Prévision de trésorerie** : somme des montants prévus des échéances non payées dont la date limite tombe dans les 30, 60 et 90 prochains jours (les échéances en retard comptées à part, en rouge). Une échéance sans montant prévu est signalée « montant inconnu », jamais comptée pour zéro en silence. Affichée sur le dashboard, globale et par véhicule.
- **Export CSV des dépenses** : toutes les dépenses de la période choisie (date, véhicule, immatriculation, catégorie, libellé, montant en FCFA entier), séparateur point-virgule et encodage UTF-8 avec BOM pour une ouverture correcte dans Excel.
- **Rapport mensuel** : e-mail au gestionnaire (échéances du mois à venir, échéances en retard, coûts du mois par véhicule). Même règle de non-doublon que les alertes.
- **Documents** : catégories fixes (carte grise, assurance, visite technique, reçus de taxes, factures d'entretien, autres) ; PDF ou photos, 50 Mo maximum ; stockage privé « documents » ; envoi avec reprise après coupure (protocole TUS) ; ouverture par lien temporaire créé au clic.
- **Palier gratuit particulier** : limité à 1 véhicule (limite appliquée côté base de données, pas seulement dans l'interface).

## Sécurité (non négociable)
- **Row Level Security activé sur toutes les tables** : un utilisateur ne voit que ses propres données.
- Fichiers privés dans Supabase Storage (URL signées), jamais publics.
- Aucune clé secrète côté client, y compris les clés d'envoi d'e-mails et WhatsApp. Variables d'environnement uniquement.
- La tâche planifiée d'alertes s'exécute côté serveur avec ses propres droits ; elle ne doit jamais exposer les données d'un utilisateur à un autre.
- Les parties auth, accès aux fichiers, calculs d'argent et envoi d'alertes doivent être relues avant le lancement. Tenir `docs/RELECTURE-SECURITE.md` à jour ; test d'isolation à relancer après chaque nouveau SQL.

## Contraintes terrain
- Téléphones d'entrée de gamme, connexion lente et instable : pages légères, compression des images avant envoi, envoi de fichiers avec reprise après coupure.
- Saisie hors ligne des dépenses (réutiliser le mécanisme d'IziChantier : page statique gardée par le service worker, IndexedDB, envoi au retour du réseau sans doublon).
- Interface lisible en plein soleil, gros chiffres, peu de texte.

## Design et marque
Même famille qu'IziChantier : police Plus Jakarta Sans, cartes blanches à coins très arrondis et ombre douce, ton rassurant.

**Logo retenu le 19 décembre 2026** : version haut de gamme générée avec Higgsfield (job `baed6646-5e3a-48a5-a77f-75de60b9b5e1`), avec ses déclinaisons Higgsfield : SVG avec « Izi » en orange plein `#F2600C` (`fa859410-117b-46e1-9043-0f7cf514e477`, remplace `c9ea87a9-9836-4d7c-b3da-655cf57d6bb0` où « Izi » était transparent). Déclinaisons pour le site, faites le 19 décembre 2026 à partir de ce SVG validé : icône seule sur fond transparent (`8bf3f805-856e-4254-a150-4c8ebb3cd40d`, pour l'icône d'application et l'apple-touch-icon), logo sur fond bleu nuit (`07e1e70c-37ed-42c6-9b6e-c66660f4b601`, pied de page et sections sombres), favicon simplifié sans la vague (`b5ff1e90-84b9-4fc8-829f-a11b015dc710`), image de partage avec « Votre flotte, toujours en règle. » (`0f09d2c9-6253-4e01-a24d-676dc0daffb8`, à recadrer en 1200 × 630 pour `opengraph-image.png`). Les anciennes déclinaisons `4d15e6b8…` et `d7c32554…` ne servent plus. Ce sont ces fichiers qui font foi ; les SVG redessinés précédemment ne servent plus que de secours. Description : symbole « jauge », carré arrondi en dégradé chaud **`#FFA81C` → `#F2600C` → `#B4300A`**, vague orange en bas ; compteur à arc blanc épais qui se termine par trois graduations orange clair (`#FED7AA`, `#FDBA74`, `#FB923C`), « l'échéance approche » ; aiguille blanche effilée pointée vers les graduations, moyeu blanc. Le favicon reprend le symbole sans la vague. Nom écrit « **Izi** » (Plus Jakarta Sans 800, dégradé orange `#F97316` → `#E4570B`) + « Flotte » (700, bleu nuit `#12123A`). Sur fond sombre : « Izi » en `#FDBA74`, « Flotte » en blanc. Fichiers (texte vectorisé) : `iziflotte-logo.svg`, `iziflotte-logo-fond-sombre.svg`, `iziflotte-symbole.svg`, `iziflotte-favicon.svg`, icônes PNG 512/192/180, à ranger dans `docs/marque/`. Ne pas redessiner le logo : partir de ces fichiers.

**Règle d'interface** : l'orange est la couleur de la marque (logo, boutons principaux) ; il ne doit pas se confondre avec les statuts. Le statut « à venir » utilise l'ambre `#B45309` sur fond `#FEF3C7`, « en retard » le rouge, « à jour » le vert, et chaque statut est **toujours écrit en toutes lettres**, jamais signalé par la couleur seule. Navigation prévue : Accueil, Véhicules, Échéances, Dépenses, Documents.

## Modèle économique (après le pilote)
Abonnement mensuel **par véhicule** en FCFA, tarif dégressif pour les PME, palier gratuit pour 1 véhicule. Paiement par mobile money (MTN, Moov) et carte bancaire. Annuaire de garages et d'assureurs partenaires (commissions) à étudier plus tard.

## Conventions de travail
- Avancer par **petites tranches livrables**, chacune testée avant la suivante (voir PLAN.md).
- **Tests automatiques obligatoires** sur les calculs d'argent (coût total, coût par kilomètre, prévision de trésorerie, export CSV) et sur la logique des alertes (calcul des dates, périodicité, non-doublon, kilométrage).
- Toute décision produit non couverte ici : poser la question plutôt que deviner.

## Points à confirmer
1. Absence de marque identique dans la base de l'OAPI (nom IziFlotte retenu, domaine acheté).
2. Liste exacte des taxes au Bénin à vérifier avec des gérants de flotte (TVM annuelle, date limite fixée chaque année par la DGI, à payer avant la visite technique).

## Décisions du 19 décembre 2026
- Cible : **UEMOA, Bénin d'abord** (la France n'est pas visée au lancement).
- Motos-taxis : **V2**, après le pilote.
- Alertes : **e-mail seul** au lancement, WhatsApp dès validation des modèles par Meta.
- Fréquences par défaut au Bénin (modifiables par échéance) : assurance annuelle, TVM annuelle, **visite technique annuelle** (confirmé), **vidange tous les 5 000 km ou tous les 3 mois, au premier des deux atteint** (confirmé ; migrations `0005` et `0008`). Une vidange passe « à venir » à moins de **500 km** de la limite (seuil proposé, à confirmer) ; le compteur entre deux relevés est estimé d'après l'usage moyen et toujours affiché comme estimation.
- Palier gratuit : **1 véhicule**, mais **pendant le pilote, aucun compte n'est limité** (formule `pilote` attribuée par défaut, migration `0003`). La limite d'1 véhicule (formule `gratuit`) est déjà codée dans la base et sera réactivée après le pilote par une nouvelle migration.
