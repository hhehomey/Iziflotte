import Link from "next/link";
import { FormulaireDocument } from "@/components/formulaire-document";
import { categoriePourEcheance, estCategorie, estUuid } from "@/lib/documents";
import { creerClientServeur } from "@/lib/supabase/server";

export const metadata = { title: "Ajouter un document" };

export default async function PageNouveauDocument({ searchParams }: { searchParams: Promise<{ vehicule?: string; categorie?: string; echeance?: string }> }) {
  const { vehicule: vehiculeDemande, categorie: categorieDemandee, echeance: echeanceId } = await searchParams;
  const supabase = await creerClientServeur();
  const [
    {
      data: { user },
    },
    { data: vehicules },
  ] = await Promise.all([supabase.auth.getUser(), supabase.from("vehicules").select("id, nom, immatriculation").is("archive_le", null).order("nom")]);
  // Document joint à une échéance : le véhicule et la catégorie viennent de l'échéance.
  const { data: echeance } = echeanceId && estUuid(echeanceId)
    ? await supabase.from("echeances").select("id, libelle, vehicule_id, type_code").eq("id", echeanceId).maybeSingle<{ id: string; libelle: string; vehicule_id: string; type_code: string }>()
    : { data: null };
  const vehicule = echeance?.vehicule_id ?? vehiculeDemande;
  const categorie = echeance ? categoriePourEcheance(echeance.type_code) : categorieDemandee;

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <Link href={echeance ? `/echeances/${echeance.id}` : `/documents${vehicule && estUuid(vehicule) ? `?vehicule=${vehicule}` : ""}`} className="lien text-sm">
          ← {echeance ? echeance.libelle : "Documents"}
        </Link>
        <h1 className="mt-2 text-3xl font-extrabold">{echeance ? "Joindre un document" : "Ajouter un document"}</h1>
        <p className="text-gris">Si la connexion coupe pendant l&apos;envoi, il reprend tout seul là où il s&apos;était arrêté.</p>
      </div>
      <div className="carte">
        <FormulaireDocument
          utilisateur={user!.id}
          vehicules={vehicules ?? []}
          vehiculeInitial={vehicule && vehicules?.some((v) => v.id === vehicule) ? vehicule : undefined}
          categorieInitiale={categorie && estCategorie(categorie) ? categorie : undefined}
          echeance={echeance ? { id: echeance.id, libelle: echeance.libelle } : undefined}
        />
      </div>
    </div>
  );
}
