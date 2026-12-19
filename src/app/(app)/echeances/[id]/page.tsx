import Link from "next/link";
import { notFound } from "next/navigation";
import { BoutonAction } from "@/components/bouton-action";
import { FormulaireRenouvellement } from "@/components/formulaire-renouvellement";
import { StatutEcheanceBadge } from "@/components/statut-echeance";
import { formaterFCFA } from "@/lib/argent";
import { ajouterMois, aujourdhuiBenin, formaterDate } from "@/lib/dates";
import { libellePeriodicite, texteDelai } from "@/lib/echeances";
import { etatEcheance } from "@/lib/etat-echeance";
import { texteKilometrique } from "@/lib/kilometrage";
import { formaterKilometrage } from "@/lib/vehicules";
import { creerClientServeur } from "@/lib/supabase/server";
import { renouvelerEcheance, supprimerEcheance } from "../actions";

export const metadata = { title: "Échéance" };

type Echeance = {
  id: string;
  vehicule_id: string;
  libelle: string;
  date_limite: string;
  montant_prevu: number | null;
  reference: string | null;
  periodicite_mois: number | null;
  statut: "ouverte" | "cloturee";
  cloturee_le: string | null;
  montant_paye: number | null;
  suivante_id: string | null;
  km_limite: number | null;
  intervalle_km: number | null;
  km_paiement: number | null;
  vehicule: { nom: string; immatriculation: string } | null;
};

export default async function PageEcheance({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await creerClientServeur();
  const { data: e } = await supabase
    .from("echeances")
    .select("id, vehicule_id, libelle, date_limite, montant_prevu, reference, periodicite_mois, statut, cloturee_le, montant_paye, suivante_id, km_limite, intervalle_km, km_paiement, vehicule:vehicules(nom, immatriculation)")
    .eq("id", id)
    .maybeSingle<Echeance>();
  if (!e) notFound();

  const aujourdhui = aujourdhuiBenin();
  const ouverte = e.statut === "ouverte";
  const { data: releves } = await supabase
    .from("releves_km")
    .select("kilometrage, releve_le")
    .eq("vehicule_id", e.vehicule_id)
    .returns<{ kilometrage: number; releve_le: string }[]>();
  const etat = etatEcheance(e, releves ?? [], aujourdhui);

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <Link href={`/vehicules/${e.vehicule_id}`} className="lien text-sm">← {e.vehicule?.nom ?? "Véhicule"}</Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">{e.libelle}</h1>
          <p className="font-semibold text-gris">{e.vehicule?.nom} · {e.vehicule?.immatriculation}</p>
        </div>
        {ouverte ? (
          <StatutEcheanceBadge statut={etat.statut} />
        ) : (
          <span className="rounded-full bg-fond px-3 py-1 text-xs font-bold text-gris">Payée</span>
        )}
      </div>

      <section className="carte space-y-2">
        <p className="text-sm font-semibold text-gris">Date limite</p>
        <p className="text-2xl font-extrabold">{formaterDate(e.date_limite)}</p>
        {ouverte && <p className="font-semibold">{texteDelai(e.date_limite, aujourdhui)}</p>}
        {e.km_limite != null && (
          <div className="pt-2">
            <p className="text-sm font-semibold text-gris">Ou au kilométrage</p>
            <p className="text-2xl font-extrabold">{formaterKilometrage(e.km_limite)}</p>
            {ouverte && etat.km && (
              <p className="font-semibold">
                {texteKilometrique(etat.km, formaterKilometrage)}
                {etat.km.dateEstimee ? ` · atteint vers le ${formaterDate(etat.km.dateEstimee)} (estimation)` : ""}
              </p>
            )}
            {ouverte && !etat.km && <p className="text-sm text-gris">Notez le kilométrage du véhicule pour suivre ce rappel.</p>}
          </div>
        )}
        <dl className="grid grid-cols-2 gap-3 pt-3 text-sm">
          <div>
            <dt className="text-gris">Montant prévu</dt>
            <dd className="font-semibold">{e.montant_prevu !== null ? formaterFCFA(e.montant_prevu) : "Montant inconnu"}</dd>
          </div>
          <div>
            <dt className="text-gris">Renouvellement</dt>
            <dd className="font-semibold">{libellePeriodicite(e.periodicite_mois)}</dd>
          </div>
          {e.intervalle_km && (
            <div>
              <dt className="text-gris">Au kilométrage</dt>
              <dd className="font-semibold">Tous les {formaterKilometrage(e.intervalle_km)}</dd>
            </div>
          )}
          {!ouverte && e.km_paiement != null && (
            <div>
              <dt className="text-gris">Compteur au paiement</dt>
              <dd className="font-semibold">{formaterKilometrage(e.km_paiement)}</dd>
            </div>
          )}
          {e.reference && (
            <div>
              <dt className="text-gris">Référence</dt>
              <dd className="font-semibold">{e.reference}</dd>
            </div>
          )}
          {!ouverte && e.cloturee_le && (
            <div>
              <dt className="text-gris">Payée le</dt>
              <dd className="font-semibold">
                {formaterDate(e.cloturee_le)}
                {e.montant_paye ? ` · ${formaterFCFA(e.montant_paye)}` : ""}
              </dd>
            </div>
          )}
        </dl>
        {!ouverte && e.suivante_id && (
          <Link href={`/echeances/${e.suivante_id}`} className="lien inline-block pt-2 text-sm">Voir l&apos;échéance suivante</Link>
        )}
      </section>

      {ouverte && (
        <>
          <section className="carte space-y-4">
            <h2 className="text-xl font-bold">C&apos;est payé ?</h2>
            <FormulaireRenouvellement
              action={renouvelerEcheance.bind(null, e.id, e.vehicule_id)}
              aujourdhui={aujourdhui}
              montantPrevu={e.montant_prevu}
              prochaineDate={e.periodicite_mois ? ajouterMois(e.date_limite, e.periodicite_mois) : null}
              avecKilometrage={e.intervalle_km != null || e.km_limite != null}
            />
          </section>

          <section className="carte space-y-3">
            <Link href={`/echeances/${e.id}/modifier`} className="bouton-secondaire w-full">Modifier l&apos;échéance</Link>
            <BoutonAction
              action={supprimerEcheance.bind(null, e.id, e.vehicule_id)}
              libelle="Supprimer l'échéance"
              enCoursLibelle="Suppression…"
              confirmation="Je confirme : cette échéance a été saisie par erreur."
              danger
            />
          </section>
        </>
      )}
    </div>
  );
}
