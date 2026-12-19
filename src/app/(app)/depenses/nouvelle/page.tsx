import Link from "next/link";
import { redirect } from "next/navigation";
import { FormulaireDepense } from "@/components/formulaire-depense";
import { aujourdhuiBenin } from "@/lib/dates";
import { creerClientServeur } from "@/lib/supabase/server";
import { creerDepense } from "../actions";

export const metadata = { title: "Ajouter une dépense" };

export default async function PageNouvelleDepense({ searchParams }: { searchParams: Promise<{ vehicule?: string }> }) {
  const { vehicule } = await searchParams;
  const supabase = await creerClientServeur();
  const { data: vehicules } = await supabase.from("vehicules").select("id, nom, immatriculation").is("archive_le", null).order("nom");
  if (!vehicules?.length) redirect("/vehicules/nouveau");
  const choisi = vehicules.find((v) => v.id === vehicule)?.id;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <Link href={choisi ? `/vehicules/${choisi}` : "/depenses"} className="lien text-sm">← Retour</Link>
      <h1 className="text-3xl font-extrabold">Ajouter une dépense</h1>
      <div className="carte">
        <FormulaireDepense action={creerDepense} vehicules={vehicules} aujourdhui={aujourdhuiBenin()} valeurs={{ vehicule_id: choisi }} bouton="Enregistrer la dépense" />
      </div>
    </div>
  );
}
