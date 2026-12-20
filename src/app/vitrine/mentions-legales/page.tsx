import type { Metadata } from "next";
import { PageLegale } from "@/components/page-legale";
import { EDITEUR, MISE_A_JOUR_LEGALE } from "@/lib/editeur";

export const metadata: Metadata = {
  title: "Mentions légales · IziFlotte",
  alternates: { canonical: "https://www.iziflotte.com/mentions-legales" },
};
export const dynamic = "force-static";

export default function MentionsLegales() {
  return (
    <PageLegale titre="Mentions légales" miseAJour={MISE_A_JOUR_LEGALE}>
      <section className="space-y-2">
        <h2>Éditeur</h2>
        <p>
          Le site iziflotte.com et l&apos;application app.iziflotte.com (« IziFlotte ») sont édités par <strong>{EDITEUR.nom}</strong>, {EDITEUR.forme.toLowerCase()}
          {EDITEUR.capital ? ` au capital de ${EDITEUR.capital}` : ""}.
        </p>
        <ul>
          {EDITEUR.siege && <li>Siège social : {EDITEUR.siege}</li>}
          {EDITEUR.immatriculation && <li>Immatriculation : {EDITEUR.immatriculation}</li>}
          {EDITEUR.directeurPublication && <li>Directeur de la publication : {EDITEUR.directeurPublication}</li>}
          <li>
            Contact : <a href={`mailto:${EDITEUR.contact}`}>{EDITEUR.contact}</a>
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2>Hébergement</h2>
        <ul>
          <li>Site et application : Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis (vercel.com).</li>
          <li>Base de données, comptes et fichiers : Supabase (supabase.com), serveurs situés dans l&apos;Union européenne.</li>
          <li>Envoi des e-mails : Resend, Plus Five Five, Inc., États-Unis (resend.com).</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2>Propriété intellectuelle</h2>
        <p>
          Le nom IziFlotte, le logo, les textes et l&apos;application sont la propriété de {EDITEUR.nom}. Toute reproduction sans autorisation écrite est interdite. Les données et documents que vous enregistrez dans
          IziFlotte restent les vôtres.
        </p>
      </section>

      <section className="space-y-2">
        <h2>Données personnelles</h2>
        <p>
          Ce que nous faisons de vos données et vos droits sont expliqués dans la <a href="/confidentialite">politique de confidentialité</a>.
        </p>
      </section>
    </PageLegale>
  );
}
