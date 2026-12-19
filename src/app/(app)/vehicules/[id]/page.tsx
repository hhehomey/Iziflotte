import Link from "next/link";
import { notFound } from "next/navigation";
import { BoutonAction } from "@/components/bouton-action";
import { FormulaireReleve } from "@/components/formulaire-releve";
import { StatutVehicule } from "@/components/statut-vehicule";
import { creerClientServeur } from "@/lib/supabase/server";
import { CARBURANTS, formaterKilometrage, type Carburant, type Statut } from "@/lib/vehicules";
import {
  ajouterReleve,
  archiverVehicule,
  desarchiverVehicule,
  supprimerReleve,
  supprimerVehicule,
} from "../actions";

type Vehicule = {
  id: string;
  nom: string;
  immatriculation: string;
  marque: string | null;
  modele: string | null;
  annee: number | null;
  carburant: Carburant | null;
  statut: Statut;
  archive_le: string | null;
};

type Releve = { id: string; kilometrage: number; releve_le: string };

const formatDate = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

// Date du jour au Bénin (UTC+1), pour pré-remplir les relevés.
function aujourdhuiBenin() {
  return new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 10);
}

export async function generateMetadata() {
  return { title: "Fiche véhicule" };
}

export default async function FicheVehicule({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await creerClientServeur();
  const [{ data: v }, { data: releves }] = await Promise.all([
    supabase
      .from("vehicules")
      .select("id, nom, immatriculation, marque, modele, annee, carburant, statut, archive_le")
      .eq("id", id)
      .maybeSingle<Vehicule>(),
    supabase
      .from("releves_km")
      .select("id, kilometrage, releve_le")
      .eq("vehicule_id", id)
      .order("releve_le", { ascending: false })
      .order("cree_le", { ascending: false })
      .limit(10)
      .returns<Releve[]>(),
  ]);
  if (!v) notFound();

  const dernier = releves?.[0];
  const archive = Boolean(v.archive_le);

  return (
    <div className="space-y-6">
      <Link href="/vehicules" className="lien text-sm">← Véhicules</Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">{v.nom}</h1>
          <p className="text-lg font-semibold tracking-wide text-gris">{v.immatriculation}</p>
        </div>
        <StatutVehicule statut={v.statut} archive={archive} />
      </div>

      <section className="grid gap-4 sm:grid-cols-2" aria-label="Informations">
        <div className="carte">
          <p className="text-sm font-semibold text-gris">Kilométrage</p>
          <p className="mt-1 text-3xl font-extrabold">{dernier ? formaterKilometrage(dernier.kilometrage) : "—"}</p>
          <p className="text-sm text-gris">
            {dernier ? `Relevé le ${formatDate.format(new Date(dernier.releve_le))}` : "Aucun relevé pour l'instant"}
          </p>
        </div>
        <div className="carte space-y-1">
          <p className="text-sm font-semibold text-gris">Véhicule</p>
          <p className="font-semibold">{[v.marque, v.modele].filter(Boolean).join(" ") || "Marque et modèle non renseignés"}</p>
          <p className="text-gris">
            {v.annee ? `Année ${v.annee}` : "Année non renseignée"}
            {" · "}
            {v.carburant ? CARBURANTS[v.carburant] : "carburant non renseigné"}
          </p>
          {!archive && (
            <Link href={`/vehicules/${v.id}/modifier`} className="lien inline-block pt-2 text-sm">Modifier les informations</Link>
          )}
        </div>
      </section>

      <section className="carte space-y-4">
        <h2 className="text-xl font-bold">Échéances</h2>
        <p className="text-gris">Assurance, visite technique, taxes et vidange arrivent à la prochaine étape.</p>
      </section>

      {!archive && (
        <section className="carte space-y-4">
          <h2 className="text-xl font-bold">Noter le kilométrage</h2>
          <FormulaireReleve action={ajouterReleve.bind(null, v.id)} aujourdhui={aujourdhuiBenin()} />
          {releves && releves.length > 0 && (
            <div>
              <h3 className="mb-2 font-semibold">Derniers relevés</h3>
              <ul className="divide-y divide-bordure">
                {releves.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                    <span>
                      <span className="font-semibold">{formaterKilometrage(r.kilometrage)}</span>
                      <span className="text-gris"> · {formatDate.format(new Date(r.releve_le))}</span>
                    </span>
                    <form action={supprimerReleve.bind(null, v.id, r.id)}>
                      <button type="submit" className="text-sm font-semibold text-statut-retard" aria-label={`Supprimer le relevé de ${formaterKilometrage(r.kilometrage)}`}>
                        Supprimer
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <section className="carte space-y-4">
        <h2 className="text-xl font-bold">{archive ? "Véhicule archivé" : "Archiver ou supprimer"}</h2>
        {archive ? (
          <BoutonAction action={desarchiverVehicule.bind(null, v.id)} libelle="Remettre en activité" enCoursLibelle="…" />
        ) : (
          <>
            <p className="text-sm text-gris">
              Vendu ou retiré du parc ? Archivez-le : il ne compte plus dans votre flotte, mais son historique reste consultable.
            </p>
            <BoutonAction action={archiverVehicule.bind(null, v.id)} libelle="Archiver ce véhicule" enCoursLibelle="Archivage…" />
          </>
        )}
        <BoutonAction
          action={supprimerVehicule.bind(null, v.id)}
          libelle="Supprimer définitivement"
          enCoursLibelle="Suppression…"
          confirmation="Je confirme la suppression. Possible seulement si le véhicule n'a aucun historique."
          danger
        />
      </section>
    </div>
  );
}
