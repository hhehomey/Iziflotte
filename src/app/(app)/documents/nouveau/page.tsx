import Link from "next/link";
import { FormulaireDocument } from "@/components/formulaire-document";
import { estCategorie, estUuid } from "@/lib/documents";
import { creerClientServeur } from "@/lib/supabase/server";

export const metadata = { title: "Ajouter un document" };

export default async function PageNouveauDocument({ searchParams }: { searchParams: Promise<{ vehicule?: string; categorie?: string }> }) {
  const { vehicule, categorie } = await searchParams;
  const supabase = await creerClientServeur();
  const [
    {
      data: { user },
    },
    { data: vehicules },
  ] = await Promise.all([supabase.auth.getUser(), supabase.from("vehicules").select("id, nom, immatriculation").is("archive_le", null).order("nom")]);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <Link href={`/documents${vehicule && estUuid(vehicule) ? `?vehicule=${vehicule}` : ""}`} className="lien text-sm">
          ← Documents
        </Link>
        <h1 className="mt-2 text-3xl font-extrabold">Ajouter un document</h1>
        <p className="text-gris">Si la connexion coupe pendant l&apos;envoi, il reprend tout seul là où il s&apos;était arrêté.</p>
      </div>
      <div className="carte">
        <FormulaireDocument
          utilisateur={user!.id}
          vehicules={vehicules ?? []}
          vehiculeInitial={vehicule && vehicules?.some((v) => v.id === vehicule) ? vehicule : undefined}
          categorieInitiale={categorie && estCategorie(categorie) ? categorie : undefined}
        />
      </div>
    </div>
  );
}
