/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { BoutonAction } from "@/components/bouton-action";
import { formaterFCFA } from "@/lib/argent";
import { formaterDate } from "@/lib/dates";
import { CATEGORIES, type Categorie } from "@/lib/depenses";
import { liensPhotos } from "@/lib/photos";
import { creerClientServeur } from "@/lib/supabase/server";
import { formaterKilometrage } from "@/lib/vehicules";
import { supprimerDepense } from "../actions";

export const metadata = { title: "Dépense" };

type Depense = {
  id: string;
  vehicule_id: string;
  date_depense: string;
  libelle: string;
  montant: number;
  categorie: Categorie;
  kilometrage: number | null;
  justificatif_chemin: string | null;
  vehicule: { nom: string; immatriculation: string } | null;
};

export default async function PageDepense({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ajout?: string }>;
}) {
  const { id } = await params;
  const { ajout } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await creerClientServeur();
  const [{ data: d }, { data: echeance }] = await Promise.all([
    supabase
      .from("depenses")
      .select("id, vehicule_id, date_depense, libelle, montant, categorie, kilometrage, justificatif_chemin, vehicule:vehicules(nom, immatriculation)")
      .eq("id", id)
      .maybeSingle<Depense>(),
    supabase.from("echeances").select("id").eq("depense_id", id).maybeSingle(),
  ]);
  if (!d) notFound();
  const recu = d.justificatif_chemin ? (await liensPhotos(supabase, [d.justificatif_chemin])).get(d.justificatif_chemin) : undefined;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <Link href="/depenses" className="lien text-sm">← Dépenses</Link>
      {ajout && <p role="status" className="rounded-2xl bg-statut-okFond p-3 font-semibold text-statut-ok">Dépense enregistrée.</p>}

      <section className="carte space-y-2">
        <p className="text-sm font-semibold text-gris">{CATEGORIES[d.categorie]}</p>
        <h1 className="text-2xl font-extrabold">{d.libelle}</h1>
        <p className="text-4xl font-extrabold">{formaterFCFA(d.montant)}</p>
        <p className="text-gris">
          {formaterDate(d.date_depense)} ·{" "}
          <Link href={`/vehicules/${d.vehicule_id}`} className="lien">{d.vehicule?.nom}</Link>
          {d.kilometrage !== null ? ` · ${formaterKilometrage(d.kilometrage)}` : ""}
        </p>
      </section>

      {recu && (
        <section className="carte space-y-2">
          <h2 className="font-bold">Reçu</h2>
          <a href={recu} target="_blank" rel="noopener noreferrer">
            <img src={recu} alt="Photo du reçu" className="max-h-96 w-full rounded-2xl object-contain" />
          </a>
        </section>
      )}

      {echeance ? (
        <p className="carte text-gris">
          Cette dépense vient du paiement d&apos;une échéance.{" "}
          <Link href={`/echeances/${echeance.id}`} className="lien">Voir l&apos;échéance</Link>
        </p>
      ) : (
        <section className="carte space-y-3">
          <Link href={`/depenses/${d.id}/modifier`} className="bouton-secondaire w-full">Modifier la dépense</Link>
          <BoutonAction
            action={supprimerDepense.bind(null, d.id, d.vehicule_id)}
            libelle="Supprimer la dépense"
            enCoursLibelle="Suppression…"
            confirmation="Je confirme la suppression de cette dépense."
            danger
          />
        </section>
      )}
    </div>
  );
}
