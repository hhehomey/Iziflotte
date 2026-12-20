import Link from "next/link";
import { notFound } from "next/navigation";
import { BoutonAction } from "@/components/bouton-action";
import { FormulaireReleve } from "@/components/formulaire-releve";
import { LigneEcheance, type EcheanceOuverte } from "@/components/ligne-echeance";
import { ListeDocuments, type DocumentLigne } from "@/components/liste-documents";
import { StatutVehicule } from "@/components/statut-vehicule";
import { formaterFCFA } from "@/lib/argent";
import { CATEGORIES, coutParKm, totalDepenses, type Categorie } from "@/lib/depenses";
import { prevoirTresorerie } from "@/lib/echeances";
import { aujourdhuiBenin, formaterDate } from "@/lib/dates";
import { kilometrageActuel } from "@/lib/kilometrage";
import { liensPhotos } from "@/lib/photos";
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
  photo_chemin: string | null;
};

type Releve = { id: string; kilometrage: number; releve_le: string };

type EcheanceCloturee = { id: string; libelle: string; cloturee_le: string; montant_paye: number | null };

export async function generateMetadata() {
  return { title: "Fiche véhicule" };
}

export default async function FicheVehicule({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ renouvele?: string; ajout?: string; photo?: string }>;
}) {
  const { id } = await params;
  const { renouvele, ajout, photo } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await creerClientServeur();
  const [{ data: v }, { data: releves }, { data: ouvertes }, { data: historique }, { data: depenses }] = await Promise.all([
    supabase
      .from("vehicules")
      .select("id, nom, immatriculation, marque, modele, annee, carburant, statut, archive_le, photo_chemin")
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
    supabase
      .from("echeances")
      .select("id, vehicule_id, libelle, date_limite, montant_prevu, km_limite")
      .eq("vehicule_id", id)
      .eq("statut", "ouverte")
      .order("date_limite")
      .returns<EcheanceOuverte[]>(),
    supabase
      .from("echeances")
      .select("id, libelle, cloturee_le, montant_paye")
      .eq("vehicule_id", id)
      .eq("statut", "cloturee")
      .order("cloturee_le", { ascending: false })
      .limit(20)
      .returns<EcheanceCloturee[]>(),
    supabase
      .from("depenses")
      .select("id, date_depense, libelle, montant, categorie")
      .eq("vehicule_id", id)
      .order("date_depense", { ascending: false })
      .returns<{ id: string; date_depense: string; libelle: string; montant: number; categorie: Categorie }[]>(),
  ]);
  const [{ data: tousReleves }, { data: documents }] = await Promise.all([
    supabase.from("releves_km").select("kilometrage, releve_le").eq("vehicule_id", id).returns<{ kilometrage: number; releve_le: string }[]>(),
    supabase
      .from("documents")
      .select("id, titre, categorie, type_mime, taille, date_document, cree_le, echeance_id")
      .eq("vehicule_id", id)
      .order("cree_le", { ascending: false })
      .returns<(DocumentLigne & { echeance_id: string | null })[]>(),
  ]);
  const justificatif = new Map((documents ?? []).filter((d) => d.echeance_id).map((d) => [d.echeance_id!, d.id]));
  const aujourdhui = aujourdhuiBenin();
  const coutTotal = totalDepenses(depenses ?? []);
  const kmEstime = kilometrageActuel(tousReleves ?? [], aujourdhui);
  const coutKm = coutParKm(coutTotal, (tousReleves ?? []).map((r) => r.kilometrage));
  if (!v) notFound();

  const lienPhoto = v.photo_chemin ? (await liensPhotos(supabase, [v.photo_chemin])).get(v.photo_chemin) : undefined;
  const dernier = releves?.[0];
  const archive = Boolean(v.archive_le);

  return (
    <div className="space-y-6">
      <Link href="/vehicules" className="lien text-sm">← Véhicules</Link>

      {lienPhoto && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={lienPhoto} alt={`Photo de ${v.nom}`} className="h-56 w-full rounded-carte object-cover shadow-carte sm:h-72" />
      )}
      {photo === "echec" && (
        <p role="alert" className="rounded-2xl bg-statut-bientotFond p-3 font-semibold text-statut-bientot">
          Le véhicule est enregistré, mais la photo n&apos;a pas pu être envoyée. Ajoutez-la depuis « Modifier les informations ».
        </p>
      )}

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
            {dernier ? `Relevé le ${formaterDate(dernier.releve_le)}` : "Aucun relevé pour l'instant"}
          </p>
          {kmEstime?.estime && (
            <p className="text-sm font-semibold text-gris">Aujourd&apos;hui : environ {formaterKilometrage(kmEstime.kilometrage)} (estimation)</p>
          )}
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
            <Link href={`/vehicules/${v.id}/modifier`} className="lien inline-block pt-2 text-sm">
              {v.photo_chemin ? "Modifier les informations ou la photo" : "Modifier les informations ou ajouter une photo"}
            </Link>
          )}
        </div>
      </section>

      {renouvele && (
        <p role="status" className="rounded-2xl bg-statut-okFond p-3 font-semibold text-statut-ok">
          Paiement enregistré : la dépense est ajoutée et l&apos;échéance suivante est créée.
        </p>
      )}
      {ajout && (
        <p role="status" className="rounded-2xl bg-statut-okFond p-3 font-semibold text-statut-ok">Échéance ajoutée.</p>
      )}

      <section className="carte space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Échéances</h2>
          {!archive && (
            <Link href={`/echeances/nouvelle?vehicule=${v.id}`} className="bouton-secondaire">Ajouter une échéance</Link>
          )}
        </div>
        {ouvertes && ouvertes.length > 0 ? (
          <div className="divide-y divide-bordure">
            {ouvertes.map((e) => (
              <LigneEcheance key={e.id} e={e} aujourdhui={aujourdhui} releves={tousReleves ?? []} />
            ))}
          </div>
        ) : (
          <p className="text-gris">Aucune échéance. Ajoutez l&apos;assurance, la TVM et la visite technique de ce véhicule.</p>
        )}
      </section>

      {ouvertes && ouvertes.length > 0 && (() => {
        const p = prevoirTresorerie(ouvertes, aujourdhui);
        const cases = [
          ...(p.retard.nombre ? [{ titre: "En retard", total: p.retard.total, inconnus: p.retard.montantsInconnus, retard: true }] : []),
          ...p.horizons.map((h) => ({ titre: `D'ici ${h.jours} jours`, total: h.total, inconnus: h.montantsInconnus, retard: false })),
        ];
        return (
          <section className="carte space-y-3">
            <h2 className="text-xl font-bold">Argent à prévoir</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {cases.map((c) => (
                <div key={c.titre}>
                  <p className={`text-sm font-semibold ${c.retard ? "text-statut-retard" : "text-gris"}`}>{c.titre}</p>
                  <p className="text-xl font-extrabold">{formaterFCFA(c.total)}</p>
                  {c.inconnus > 0 && (
                    <p className="text-xs font-semibold text-statut-bientot">
                      + {c.inconnus} montant{c.inconnus > 1 ? "s" : ""} inconnu{c.inconnus > 1 ? "s" : ""}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      })()}

      <section className="carte space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Dépenses</h2>
          {!archive && <Link href={`/depenses/nouvelle?vehicule=${v.id}`} className="bouton-secondaire">Ajouter une dépense</Link>}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm font-semibold text-gris">Coût total enregistré</p>
            <p className="text-2xl font-extrabold">{formaterFCFA(coutTotal)}</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-gris">Coût au kilomètre</p>
            <p className="text-2xl font-extrabold">{coutKm !== null ? formaterFCFA(coutKm) : "—"}</p>
            {coutKm === null && <p className="text-xs text-gris">Notez au moins deux kilométrages.</p>}
          </div>
        </div>
        {depenses && depenses.length > 0 && (
          <ul className="divide-y divide-bordure">
            {depenses.slice(0, 5).map((d) => (
              <li key={d.id}>
                <Link href={`/depenses/${d.id}`} className="flex items-center justify-between gap-3 py-2 hover:bg-fond/60">
                  <span className="min-w-0 truncate">
                    <span className="font-semibold">{d.libelle}</span>
                    <span className="text-gris"> · {formaterDate(d.date_depense)} · {CATEGORIES[d.categorie]}</span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold">{formaterFCFA(d.montant)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {depenses && depenses.length > 5 && (
          <Link href={`/depenses?vehicule=${v.id}&periode=tout`} className="lien text-sm">Voir toutes les dépenses de ce véhicule</Link>
        )}
      </section>

      <section className="carte space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Documents</h2>
          {!archive && <Link href={`/documents/nouveau?vehicule=${v.id}`} className="bouton-secondaire">Ajouter un document</Link>}
        </div>
        {documents && documents.length > 0 ? (
          <>
            <ListeDocuments documents={documents.slice(0, 5)} />
            {documents.length > 5 && (
              <Link href={`/documents?vehicule=${v.id}`} className="lien text-sm">
                Voir les {documents.length} documents
              </Link>
            )}
          </>
        ) : (
          <p className="text-gris">Carte grise, attestation d&apos;assurance, reçus : rangez-les ici pour les avoir toujours sur vous.</p>
        )}
      </section>

      <section className="carte space-y-3">
        <h2 className="text-xl font-bold">Historique des échéances payées</h2>
        {historique && historique.length > 0 ? (
          <ul className="divide-y divide-bordure">
            {historique.map((h) => (
              <li key={h.id}>
                <Link href={`/echeances/${h.id}`} className="flex items-center justify-between gap-3 py-2 hover:bg-fond/60">
                  <span>
                    <span className="font-semibold">{h.libelle}</span>
                    <span className="text-gris"> · payée le {formaterDate(h.cloturee_le)}</span>
                    {justificatif.has(h.id) && <span className="text-gris"> · justificatif joint</span>}
                  </span>
                  <span className="text-sm font-semibold">{h.montant_paye ? formaterFCFA(h.montant_paye) : "—"}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-gris">Les échéances payées apparaîtront ici (assurances, TVM et visites précédentes).</p>
        )}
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
                      <span className="text-gris"> · {formaterDate(r.releve_le)}</span>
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
