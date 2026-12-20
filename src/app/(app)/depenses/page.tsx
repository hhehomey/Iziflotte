import Link from "next/link";
import { formaterFCFA } from "@/lib/argent";
import { aujourdhuiBenin, formaterDate } from "@/lib/dates";
import { bornesPeriode, CATEGORIES, lirePeriode, PERIODES, totalDepenses, type Categorie } from "@/lib/depenses";
import { creerClientServeur } from "@/lib/supabase/server";

export const metadata = { title: "Dépenses" };

type Ligne = {
  id: string;
  date_depense: string;
  libelle: string;
  montant: number;
  categorie: Categorie;
  vehicule: { nom: string } | null;
};

export default async function PageDepenses({
  searchParams,
}: {
  searchParams: Promise<{ periode?: string; vehicule?: string }>;
}) {
  const { periode: p, vehicule } = await searchParams;
  const periode = lirePeriode(p);
  const aujourdhui = aujourdhuiBenin();
  const { debut, fin } = bornesPeriode(periode, aujourdhui);
  const supabase = await creerClientServeur();

  const { data: vehicules } = await supabase.from("vehicules").select("id, nom").order("nom");
  const vehiculeChoisi = vehicules?.find((v) => v.id === vehicule)?.id;

  // Toutes les dépenses de la période (par pages de 1 000) : le total doit être exact, même au-delà de l'affichage.
  const toutes: Ligne[] = [];
  let error = false;
  for (let page = 0; page < 50; page++) {
    let requete = supabase
      .from("depenses")
      .select("id, date_depense, libelle, montant, categorie, vehicule:vehicules(nom)")
      .order("date_depense", { ascending: false })
      .order("cree_le", { ascending: false })
      .order("id")
      .range(page * 1000, page * 1000 + 999);
    if (debut) requete = requete.gte("date_depense", debut);
    if (fin) requete = requete.lte("date_depense", fin);
    if (vehiculeChoisi) requete = requete.eq("vehicule_id", vehiculeChoisi);
    const r = await requete.returns<Ligne[]>();
    if (r.error) {
      error = true;
      break;
    }
    toutes.push(...r.data);
    if (r.data.length < 1000) break;
  }
  const depenses = error ? null : toutes;
  const AFFICHEES = 200;
  const lienExport = `/depenses/export?periode=${periode}${vehiculeChoisi ? `&vehicule=${vehiculeChoisi}` : ""}`;

  const total = totalDepenses(depenses ?? []);
  const parCategorie = Object.keys(CATEGORIES)
    .map((c) => ({ c: c as Categorie, t: totalDepenses((depenses ?? []).filter((d) => d.categorie === c)) }))
    .filter((x) => x.t > 0)
    .sort((a, b) => b.t - a.t);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Dépenses</h1>
        {Boolean(vehicules?.length) && (
          <Link href={`/depenses/nouvelle${vehiculeChoisi ? `?vehicule=${vehiculeChoisi}` : ""}`} className="bouton w-auto">
            Ajouter une dépense
          </Link>
        )}
      </div>

      <form method="get" className="carte grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div>
          <label htmlFor="periode" className="etiquette">Période</label>
          <select id="periode" name="periode" defaultValue={periode} className="champ">
            {Object.entries(PERIODES).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="vehicule" className="etiquette">Véhicule</label>
          <select id="vehicule" name="vehicule" defaultValue={vehiculeChoisi ?? ""} className="champ">
            <option value="">Tous les véhicules</option>
            {vehicules?.map((v) => (
              <option key={v.id} value={v.id}>{v.nom}</option>
            ))}
          </select>
        </div>
        <button type="submit" className="bouton-secondaire">Afficher</button>
      </form>

      {error && <p role="alert" className="carte font-semibold text-statut-retard">Impossible de charger les dépenses. Vérifiez votre connexion.</p>}

      <section className="carte">
        <p className="text-sm font-semibold text-gris">Total · {PERIODES[periode].toLowerCase()}</p>
        <p className="mt-1 text-4xl font-extrabold">{formaterFCFA(total)}</p>
        {depenses && depenses.length > 0 && (
          <a href={lienExport} download className="bouton-secondaire mt-3 inline-flex w-auto">
            Télécharger pour Excel (CSV)
          </a>
        )}
        {parCategorie.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2 text-sm">
            {parCategorie.map((x) => (
              <li key={x.c} className="rounded-full bg-fond px-3 py-1">
                <span className="font-semibold">{CATEGORIES[x.c]}</span> {formaterFCFA(x.t)}
              </li>
            ))}
          </ul>
        )}
      </section>

      {!error && depenses?.length === 0 && (
        <div className="carte">
          <p className="text-lg font-semibold">Aucune dépense sur cette période.</p>
          <p className="mt-1 text-gris">Notez les pleins, réparations et achats : IziFlotte calcule ce que coûte chaque véhicule.</p>
        </div>
      )}

      {depenses && depenses.length > 0 && (
        <ul className="carte divide-y divide-bordure">
          {depenses.slice(0, AFFICHEES).map((d) => (
            <li key={d.id}>
              <Link href={`/depenses/${d.id}`} className="flex items-start justify-between gap-3 py-3 hover:bg-fond/60">
                <div className="min-w-0">
                  <p className="font-bold">{d.libelle}</p>
                  <p className="truncate text-sm text-gris">
                    {formaterDate(d.date_depense)} · {d.vehicule?.nom ?? "—"} · {CATEGORIES[d.categorie]}
                  </p>
                </div>
                <span className="shrink-0 font-bold">{formaterFCFA(d.montant)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {depenses && depenses.length > AFFICHEES && (
        <p className="text-sm text-gris">
          Les {AFFICHEES} plus récentes sont affichées sur {depenses.length}. Le total et le fichier CSV les comptent toutes.
        </p>
      )}
    </div>
  );
}
