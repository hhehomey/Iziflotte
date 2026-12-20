import Link from "next/link";
import { LigneEcheance, type EcheanceOuverte } from "@/components/ligne-echeance";
import { formaterFCFA } from "@/lib/argent";
import { aujourdhuiBenin, formaterDate } from "@/lib/dates";
import { bornesPeriode } from "@/lib/depenses";
import { coutDuMois, prevoirParVehicule, vehiculesASurveiller } from "@/lib/tableau-de-bord";
import { prevoirTresorerie, type Prevision } from "@/lib/echeances";
import { etatEcheance } from "@/lib/etat-echeance";
import { relevesParVehicule } from "@/lib/kilometrage";
import { creerClientServeur } from "@/lib/supabase/server";

export const metadata = { title: "Accueil" };

function MontantPrevu({ total, inconnus }: { total: number; inconnus: number }) {
  return (
    <>
      <p className="mt-1 text-2xl font-extrabold">{formaterFCFA(total)}</p>
      {inconnus > 0 && (
        <p className="text-sm font-semibold text-statut-bientot">
          + {inconnus} montant{inconnus > 1 ? "s" : ""} inconnu{inconnus > 1 ? "s" : ""}
        </p>
      )}
    </>
  );
}

function PrevisionCompacte({ p }: { p: Prevision }) {
  return (
    <dl className="grid grid-cols-4 gap-2 text-sm">
      <div>
        <dt className="text-gris">En retard</dt>
        <dd className={`font-bold ${p.retard.nombre ? "text-statut-retard" : ""}`}>
          {p.retard.nombre ? formaterFCFA(p.retard.total) : "—"}
          {p.retard.montantsInconnus > 0 && <span className="block text-xs font-semibold text-statut-bientot">+ montant inconnu</span>}
        </dd>
      </div>
      {p.horizons.map((h) => (
        <div key={h.jours}>
          <dt className="text-gris">{h.jours} jours</dt>
          <dd className="font-bold">
            {formaterFCFA(h.total)}
            {h.montantsInconnus > 0 && <span className="block text-xs font-semibold text-statut-bientot">+ montant inconnu</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default async function Accueil() {
  const supabase = await creerClientServeur();
  const aujourdhui = aujourdhuiBenin();
  const mois = bornesPeriode("mois", aujourdhui);
  const [{ data: echeances }, { data: vehicules }, { data: depensesMois }] = await Promise.all([
    supabase
      .from("echeances")
      .select("id, vehicule_id, libelle, date_limite, montant_prevu, km_limite, vehicule:vehicules!inner(nom, immatriculation)")
      .eq("statut", "ouverte")
      .is("vehicules.archive_le", null)
      .order("date_limite")
      .returns<EcheanceOuverte[]>(),
    supabase.from("vehicules").select("id, nom, immatriculation, statut").is("archive_le", null).order("nom").returns<{ id: string; nom: string; immatriculation: string; statut: string }[]>(),
    supabase.from("depenses").select("vehicule_id, montant").gte("date_depense", mois.debut!).lte("date_depense", mois.fin!).returns<{ vehicule_id: string; montant: number }[]>(),
  ]);
  const nbVehicules = vehicules?.length ?? 0;
  const { data: tousReleves } = await supabase
    .from("releves_km")
    .select("vehicule_id, kilometrage, releve_le")
    .gte("releve_le", new Date(Date.now() - 200 * 86_400_000).toISOString().slice(0, 10))
    .returns<{ vehicule_id: string; kilometrage: number; releve_le: string }[]>();
  const releves = relevesParVehicule(tousReleves ?? []);
  const statutDe = (e: EcheanceOuverte) => etatEcheance(e, releves.get(e.vehicule_id), aujourdhui).statut;

  const liste = echeances ?? [];
  const enRetard = liste.filter((e) => statutDe(e) === "en_retard");
  const aVenir = liste.filter((e) => statutDe(e) === "a_venir");
  const prevision = prevoirTresorerie(liste, aujourdhui);
  const urgentes = [...enRetard, ...aVenir].slice(0, 5);
  const cout = coutDuMois(depensesMois ?? []);
  const parVehicule = prevoirParVehicule(liste, vehicules ?? [], aujourdhui);
  const aSurveiller = vehiculesASurveiller(vehicules ?? [], liste.map((e) => ({ vehicule_id: e.vehicule_id, statut: statutDe(e) })));
  const nomMois = new Date(`${aujourdhui}T12:00:00Z`).toLocaleDateString("fr-FR", { month: "long", timeZone: "UTC" });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold">Bonjour</h1>
        <p className="mt-1 text-gris">Votre flotte en un coup d&apos;œil · {formaterDate(aujourdhui)}</p>
      </div>

      {!nbVehicules ? (
        <section className="carte">
          <h2 className="text-xl font-bold">Commencez par ajouter votre premier véhicule</h2>
          <p className="mt-1 text-gris">
            Ensuite, notez ses échéances (assurance, TVM, visite technique, vidange) : IziFlotte vous prévient avant chaque date limite.
          </p>
          <Link href="/vehicules/nouveau" className="bouton mt-4 sm:w-auto">Ajouter un véhicule</Link>
        </section>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-3" aria-label="Résumé">
            <Link href="/echeances" className="carte block">
              <p className="text-sm font-semibold text-gris">En retard</p>
              <p className={`mt-1 text-4xl font-extrabold ${enRetard.length ? "text-statut-retard" : ""}`}>{enRetard.length}</p>
              <p className="text-sm text-gris">{enRetard.length ? "à régler au plus vite" : "aucune échéance dépassée"}</p>
            </Link>
            <Link href="/echeances" className="carte block">
              <p className="text-sm font-semibold text-gris">À venir (30 jours)</p>
              <p className={`mt-1 text-4xl font-extrabold ${aVenir.length ? "text-statut-bientot" : ""}`}>{aVenir.length}</p>
              <p className="text-sm text-gris">{nbVehicules} véhicule{nbVehicules > 1 ? "s" : ""} suivi{nbVehicules > 1 ? "s" : ""}</p>
            </Link>
            <Link href="/depenses?periode=mois" className="carte block">
              <p className="text-sm font-semibold text-gris">Dépensé en {nomMois}</p>
              <p className="mt-1 text-3xl font-extrabold">{formaterFCFA(cout.total)}</p>
              <p className="text-sm text-gris">
                {cout.nombre ? `${cout.nombre} dépense${cout.nombre > 1 ? "s" : ""}` : "aucune dépense ce mois-ci"}
              </p>
            </Link>
          </section>

          <section className="carte" aria-labelledby="titre-prevision">
            <h2 id="titre-prevision" className="text-lg font-bold">Argent à prévoir</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-4">
              {prevision.retard.nombre > 0 && (
                <div>
                  <p className="text-sm font-semibold text-statut-retard">En retard</p>
                  <MontantPrevu total={prevision.retard.total} inconnus={prevision.retard.montantsInconnus} />
                </div>
              )}
              {prevision.horizons.map((h) => (
                <div key={h.jours}>
                  <p className="text-sm font-semibold text-gris">D&apos;ici {h.jours} jours</p>
                  <MontantPrevu total={h.total} inconnus={h.montantsInconnus} />
                </div>
              ))}
            </div>
          </section>

          {aSurveiller.length > 0 && (
            <section className="carte">
              <h2 className="text-lg font-bold">Véhicules à surveiller</h2>
              <ul className="mt-1 divide-y divide-bordure">
                {aSurveiller.map((v) => (
                  <li key={v.id}>
                    <Link href={`/vehicules/${v.id}`} className="flex items-center justify-between gap-3 py-3">
                      <span className="min-w-0">
                        <span className="block font-semibold">{v.nom}</span>
                        <span className="block truncate text-sm text-gris">{v.immatriculation}</span>
                      </span>
                      <span className="shrink-0 text-right text-sm font-semibold">
                        {v.raisons.map((r) => (
                          <span key={r} className={`block ${r.includes("retard") ? "text-statut-retard" : r === "En panne" ? "text-encre" : "text-statut-bientot"}`}>
                            {r}
                          </span>
                        ))}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="carte">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold">À traiter</h2>
              <Link href="/echeances" className="lien text-sm">Tout voir</Link>
            </div>
            {urgentes.length ? (
              <div className="divide-y divide-bordure">
                {urgentes.map((e) => (
                  <LigneEcheance key={e.id} e={e} aujourdhui={aujourdhui} releves={releves.get(e.vehicule_id)} avecVehicule />
                ))}
              </div>
            ) : (
              <p className="mt-2 text-gris">Rien d&apos;urgent : aucune échéance dans les 30 prochains jours.</p>
            )}
          </section>

          {parVehicule.length > 0 && nbVehicules > 1 && (
            <section className="carte" aria-labelledby="titre-par-vehicule">
              <h2 id="titre-par-vehicule" className="text-lg font-bold">Argent à prévoir par véhicule</h2>
              <ul className="mt-1 divide-y divide-bordure">
                {parVehicule.map(({ vehicule: v, prevision }) => (
                  <li key={v.id} className="space-y-2 py-3">
                    <Link href={`/vehicules/${v.id}`} className="font-semibold hover:underline">
                      {v.nom} <span className="font-normal text-gris">· {v.immatriculation}</span>
                    </Link>
                    <PrevisionCompacte p={prevision} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
