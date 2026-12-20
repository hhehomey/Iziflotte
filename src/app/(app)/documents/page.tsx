import Link from "next/link";
import { ListeDocuments, type DocumentLigne } from "@/components/liste-documents";
import { CATEGORIES_DOCUMENT, estUuid } from "@/lib/documents";
import { creerClientServeur } from "@/lib/supabase/server";

export const metadata = { title: "Documents" };

type Vehicule = { id: string; nom: string; immatriculation: string };

export default async function PageDocuments({ searchParams }: { searchParams: Promise<{ vehicule?: string; ajoute?: string }> }) {
  const { vehicule: filtre, ajoute } = await searchParams;
  const supabase = await creerClientServeur();
  const { data: vehicules } = await supabase.from("vehicules").select("id, nom, immatriculation").is("archive_le", null).order("nom").returns<Vehicule[]>();
  const choisi = filtre && estUuid(filtre) ? filtre : vehicules?.length === 1 ? vehicules[0].id : null;

  let requete = supabase.from("documents").select("id, vehicule_id, titre, categorie, type_mime, taille, date_document, cree_le").order("cree_le", { ascending: false });
  if (choisi) requete = requete.eq("vehicule_id", choisi);
  const { data: documents } = await requete.returns<(DocumentLigne & { vehicule_id: string })[]>();
  const liste = documents ?? [];
  const nomVehicule = new Map((vehicules ?? []).map((v) => [v.id, `${v.nom} · ${v.immatriculation}`]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Documents</h1>
        {Boolean(vehicules?.length) && (
          <Link href={`/documents/nouveau${choisi ? `?vehicule=${choisi}` : ""}`} className="bouton w-auto">
            Ajouter un document
          </Link>
        )}
      </div>

      {ajoute && (
        <p role="status" className="rounded-2xl bg-statut-okFond p-3 font-semibold text-statut-ok">
          Document ajouté.
        </p>
      )}

      {!vehicules?.length ? (
        <div className="carte space-y-3">
          <p>Ajoutez d&apos;abord un véhicule : ses documents seront rangés dans sa fiche.</p>
          <Link href="/vehicules/nouveau" className="bouton w-auto">
            Ajouter un véhicule
          </Link>
        </div>
      ) : (
        <>
          {vehicules.length > 1 && (
            <nav aria-label="Choisir un véhicule" className="flex gap-2 overflow-x-auto pb-1">
              <Link href="/documents" className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${!choisi ? "bg-encre text-white" : "bg-white text-encre shadow-carte"}`}>
                Tous
              </Link>
              {vehicules.map((v) => (
                <Link key={v.id} href={`/documents?vehicule=${v.id}`} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${choisi === v.id ? "bg-encre text-white" : "bg-white text-encre shadow-carte"}`}>
                  {v.nom}
                </Link>
              ))}
            </nav>
          )}

          {liste.length === 0 ? (
            <div className="carte space-y-2">
              <p className="font-semibold">Aucun document pour l&apos;instant.</p>
              <p className="text-gris">Photographiez la carte grise, l&apos;attestation d&apos;assurance ou le reçu de la visite technique : vous les retrouverez ici, même sans les papiers sous la main.</p>
            </div>
          ) : (
            CATEGORIES_DOCUMENT.map((c) => {
              const docs = liste.filter((d) => d.categorie === c.code);
              if (!docs.length) return null;
              return (
                <section key={c.code} className="carte space-y-1">
                  <h2 className="text-lg font-bold">
                    {c.libelle} <span className="font-normal text-gris">({docs.length})</span>
                  </h2>
                  {!choisi ? (
                    [...new Set(docs.map((d) => d.vehicule_id))].map((vid) => (
                      <div key={vid}>
                        <p className="pt-2 text-sm font-semibold text-gris">{nomVehicule.get(vid) ?? "Véhicule archivé"}</p>
                        <ListeDocuments documents={docs.filter((d) => d.vehicule_id === vid)} suppression />
                      </div>
                    ))
                  ) : (
                    <ListeDocuments documents={docs} suppression />
                  )}
                </section>
              );
            })
          )}
        </>
      )}
    </div>
  );
}
