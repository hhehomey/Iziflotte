import type { Metadata } from "next";
import { PageLegale } from "@/components/page-legale";
import { EDITEUR, MISE_A_JOUR_LEGALE } from "@/lib/editeur";

export const metadata: Metadata = {
  title: "Politique de confidentialité · IziFlotte",
  alternates: { canonical: "https://www.iziflotte.com/confidentialite" },
};
export const dynamic = "force-static";

export default function Confidentialite() {
  return (
    <PageLegale titre="Politique de confidentialité" miseAJour={MISE_A_JOUR_LEGALE}>
      <p className="text-lg">
        En bref : vos données servent uniquement à faire fonctionner IziFlotte pour vous. Elles ne sont <strong>ni vendues, ni louées, ni utilisées pour de la publicité</strong>. Vous pouvez les
        télécharger ou tout supprimer à tout moment.
      </p>

      <section className="space-y-2">
        <h2>Qui est responsable de vos données ?</h2>
        <p>
          {EDITEUR.nom}, éditeur d&apos;IziFlotte{EDITEUR.siege ? `, ${EDITEUR.siege}` : ""}. Pour toute question : <a href={`mailto:${EDITEUR.contact}`}>{EDITEUR.contact}</a>.
        </p>
      </section>

      <section className="space-y-2">
        <h2>Quelles données ?</h2>
        <ul>
          <li>
            <strong>Votre compte</strong> : adresse e-mail et mot de passe. Le mot de passe est enregistré sous une forme chiffrée : personne, pas même nous, ne peut le lire.
          </li>
          <li>
            <strong>Votre flotte</strong> : véhicules (nom, immatriculation, marque, modèle, kilométrage, photo), échéances (assurance, taxes, visite technique, vidange…), dépenses et montants.
          </li>
          <li>
            <strong>Vos documents</strong> : les fichiers que vous ajoutez (carte grise, attestation d&apos;assurance, reçus, factures). Ils peuvent contenir le nom et l&apos;adresse du propriétaire du véhicule.
          </li>
          <li>
            <strong>Données techniques</strong> : journaux de connexion (date, adresse IP) conservés par nos hébergeurs pour la sécurité, et l&apos;historique des e-mails d&apos;alerte envoyés (pour ne jamais
            envoyer deux fois la même alerte).
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2>Pour quoi faire ?</h2>
        <ul>
          <li>Faire fonctionner le service que vous utilisez : suivi des véhicules, échéances, dépenses, documents, prévisions.</li>
          <li>Vous envoyer les alertes avant les échéances et le rapport mensuel. Vous pouvez les arrêter dans Réglages.</li>
          <li>Protéger le service et vos données (sécurité, prévention des abus).</li>
          <li>Vous répondre quand vous nous écrivez.</li>
        </ul>
        <p>
          Ces traitements reposent sur l&apos;exécution du service que vous avez demandé en créant votre compte, et sur notre intérêt légitime à le sécuriser. Aucune décision automatisée n&apos;est prise à votre
          sujet.
        </p>
      </section>

      <section className="space-y-2">
        <h2>Qui y a accès ?</h2>
        <p>Vous seul voyez les données de votre compte. Elles sont confiées à des prestataires techniques qui ne peuvent les utiliser que pour nous rendre ce service :</p>
        <ul>
          <li>Supabase : base de données, comptes et fichiers, sur des serveurs situés dans l&apos;Union européenne.</li>
          <li>Vercel Inc. (États-Unis) : hébergement de l&apos;application.</li>
          <li>Resend, Plus Five Five, Inc. (États-Unis) : envoi des e-mails (alertes, rapport mensuel, confirmation de compte).</li>
        </ul>
        <p>
          Les transferts vers ces prestataires situés hors de l&apos;Union européenne et du Bénin sont encadrés par leurs engagements contractuels de protection des données (notamment les clauses contractuelles
          types de la Commission européenne).
        </p>
      </section>

      <section className="space-y-2">
        <h2>Combien de temps ?</h2>
        <p>
          Tant que votre compte existe. Quand vous supprimez votre compte (Réglages &gt; Mon compte), vos données et vos fichiers sont effacés immédiatement ; les copies de sauvegarde techniques disparaissent
          ensuite automatiquement dans les semaines qui suivent.
        </p>
      </section>

      <section className="space-y-2">
        <h2>Cookies et stockage sur votre téléphone</h2>
        <p>
          IziFlotte n&apos;utilise que les cookies indispensables pour rester connecté. Aucun cookie publicitaire ni de mesure d&apos;audience. Pour la saisie sans réseau, les dépenses en attente sont gardées dans
          votre téléphone jusqu&apos;au retour de la connexion, puis effacées.
        </p>
      </section>

      <section className="space-y-2">
        <h2>Sécurité</h2>
        <p>
          Connexions chiffrées (HTTPS), accès limité à chaque compte et vérifié par des tests automatiques, fichiers privés ouverts uniquement par des liens valables quelques minutes, clés techniques jamais
          exposées dans l&apos;application.
        </p>
      </section>

      <section className="space-y-2">
        <h2>Vos droits</h2>
        <p>Vous pouvez à tout moment :</p>
        <ul>
          <li>consulter et corriger vos données directement dans l&apos;application ;</li>
          <li>télécharger vos dépenses (page Dépenses, bouton CSV) et vos documents ;</li>
          <li>supprimer votre compte et toutes vos données (Réglages &gt; Mon compte) ;</li>
          <li>
            demander l&apos;accès, la rectification, l&apos;effacement, la limitation ou la portabilité de vos données, ou vous opposer à un traitement, en écrivant à{" "}
            <a href={`mailto:${EDITEUR.contact}`}>{EDITEUR.contact}</a>. Nous répondons sous un mois.
          </li>
        </ul>
        <p>
          Si vous estimez que vos droits ne sont pas respectés, vous pouvez saisir l&apos;Autorité de protection des données personnelles (APDP) au Bénin, ou la CNIL en France.
        </p>
      </section>

      <section className="space-y-2">
        <h2>Changements</h2>
        <p>Si cette politique change de façon importante, nous vous prévenons par e-mail avant l&apos;entrée en vigueur.</p>
      </section>
    </PageLegale>
  );
}
