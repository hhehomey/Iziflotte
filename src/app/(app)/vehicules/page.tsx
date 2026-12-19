import Link from "next/link";
import { StatutVehicule } from "@/components/statut-vehicule";
import { liensPhotos } from "@/lib/photos";
import { creerClientServeur } from "@/lib/supabase/server";
import { formaterKilometrage, type Statut } from "@/lib/vehicules";

export const metadata = { title: "Véhicules" };

type Ligne = {
  id: string;
  nom: string;
  immatriculation: string;
  marque: string | null;
  modele: string | null;
  statut: Statut;
  archive_le: string | null;
  photo_chemin: string | null;
};

export default async function PageVehicules({ searchParams }: { searchParams: Promise<{ archives?: string }> }) {
  const { archives } = await searchParams;
  const voirArchives = archives === "1";
  const supabase = await creerClientServeur();

  let requete = supabase
    .from("vehicules")
    .select("id, nom, immatriculation, marque, modele, statut, archive_le, photo_chemin")
    .order("nom");
  requete = voirArchives ? requete.not("archive_le", "is", null) : requete.is("archive_le", null);
  const [{ data: vehicules, error }, { data: kms }] = await Promise.all([
    requete.returns<Ligne[]>(),
    supabase.from("vehicules_kilometrage").select("vehicule_id, kilometrage").returns<{ vehicule_id: string; kilometrage: number }[]>(),
  ]);
  const kmParVehicule = new Map((kms ?? []).map((k) => [k.vehicule_id, k.kilometrage]));
  const photos = await liensPhotos(supabase, (vehicules ?? []).map((v) => v.photo_chemin));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">{voirArchives ? "Véhicules archivés" : "Véhicules"}</h1>
        {!voirArchives && (
          <Link href="/vehicules/nouveau" className="bouton w-auto">
            Ajouter un véhicule
          </Link>
        )}
      </div>

      {error && (
        <p role="alert" className="carte font-semibold text-statut-retard">
          Impossible de charger vos véhicules. Vérifiez votre connexion.
        </p>
      )}

      {!error && vehicules?.length === 0 && (
        <div className="carte">
          <p className="text-lg font-semibold">{voirArchives ? "Aucun véhicule archivé." : "Aucun véhicule pour l'instant."}</p>
          {!voirArchives && (
            <p className="mt-1 text-gris">Ajoutez votre premier véhicule pour commencer à suivre ses échéances.</p>
          )}
        </div>
      )}

      <ul className="grid gap-4 sm:grid-cols-2">
        {vehicules?.map((v) => {
          const km = kmParVehicule.get(v.id);
          return (
            <li key={v.id}>
              <Link href={`/vehicules/${v.id}`} className="carte block overflow-hidden transition hover:shadow-lg">
                {v.photo_chemin && photos.get(v.photo_chemin) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photos.get(v.photo_chemin)} alt="" loading="lazy" className="-mx-5 -mt-5 mb-4 h-40 w-[calc(100%+2.5rem)] max-w-none object-cover" />
                )}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-lg font-bold">{v.nom}</p>
                    <p className="font-semibold tracking-wide text-gris">{v.immatriculation}</p>
                  </div>
                  <StatutVehicule statut={v.statut} archive={Boolean(v.archive_le)} />
                </div>
                <p className="mt-3 text-sm text-gris">
                  {[v.marque, v.modele].filter(Boolean).join(" ") || "Marque non renseignée"}
                  {" · "}
                  {km !== undefined ? formaterKilometrage(km) : "kilométrage non saisi"}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>

      <Link href={voirArchives ? "/vehicules" : "/vehicules?archives=1"} className="lien inline-block text-sm">
        {voirArchives ? "Retour aux véhicules actifs" : "Voir les véhicules archivés"}
      </Link>
    </div>
  );
}
