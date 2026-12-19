import Link from "next/link";
import { LigneEcheance, type EcheanceOuverte } from "@/components/ligne-echeance";
import { aujourdhuiBenin } from "@/lib/dates";
import { etatEcheance } from "@/lib/etat-echeance";
import { relevesParVehicule } from "@/lib/kilometrage";
import { creerClientServeur } from "@/lib/supabase/server";

export const metadata = { title: "Échéances" };

export default async function PageEcheances() {
  const supabase = await creerClientServeur();
  const aujourdhui = aujourdhuiBenin();
  const [{ data: echeances, error }, { count: nbVehicules }] = await Promise.all([
    supabase
      .from("echeances")
      .select("id, vehicule_id, libelle, date_limite, montant_prevu, km_limite, vehicule:vehicules(nom, immatriculation)")
      .eq("statut", "ouverte")
      .order("date_limite")
      .returns<EcheanceOuverte[]>(),
    supabase.from("vehicules").select("id", { count: "exact", head: true }).is("archive_le", null),
  ]);
  const { data: tousReleves } = await supabase
    .from("releves_km")
    .select("vehicule_id, kilometrage, releve_le")
    .gte("releve_le", new Date(Date.now() - 200 * 86_400_000).toISOString().slice(0, 10))
    .returns<{ vehicule_id: string; kilometrage: number; releve_le: string }[]>();
  const releves = relevesParVehicule(tousReleves ?? []);
  const statutDe = (e: EcheanceOuverte) => etatEcheance(e, releves.get(e.vehicule_id), aujourdhui).statut;

  const groupes = [
    { titre: "En retard", liste: (echeances ?? []).filter((e) => statutDe(e) === "en_retard") },
    { titre: "Dans les 30 prochains jours", liste: (echeances ?? []).filter((e) => statutDe(e) === "a_venir") },
    { titre: "Plus tard", liste: (echeances ?? []).filter((e) => statutDe(e) === "a_jour") },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Échéances</h1>
        {Boolean(nbVehicules) && (
          <Link href="/echeances/nouvelle" className="bouton w-auto">Ajouter une échéance</Link>
        )}
      </div>

      {error && (
        <p role="alert" className="carte font-semibold text-statut-retard">Impossible de charger les échéances. Vérifiez votre connexion.</p>
      )}

      {!error && !nbVehicules && (
        <div className="carte">
          <p className="text-lg font-semibold">Ajoutez d&apos;abord un véhicule.</p>
          <Link href="/vehicules/nouveau" className="lien mt-2 inline-block">Ajouter un véhicule</Link>
        </div>
      )}

      {!error && Boolean(nbVehicules) && echeances?.length === 0 && (
        <div className="carte">
          <p className="text-lg font-semibold">Aucune échéance pour l&apos;instant.</p>
          <p className="mt-1 text-gris">Notez l&apos;assurance, la TVM et la visite technique de vos véhicules : IziFlotte vous prévient avant chaque date limite.</p>
        </div>
      )}

      {groupes.map(
        (g) =>
          g.liste.length > 0 && (
            <section key={g.titre} className="carte">
              <h2 className="text-lg font-bold">
                {g.titre} <span className="text-gris">({g.liste.length})</span>
              </h2>
              <div className="divide-y divide-bordure">
                {g.liste.map((e) => (
                  <LigneEcheance key={e.id} e={e} aujourdhui={aujourdhui} releves={releves.get(e.vehicule_id)} avecVehicule />
                ))}
              </div>
            </section>
          ),
      )}
    </div>
  );
}
