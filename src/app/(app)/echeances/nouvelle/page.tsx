import Link from "next/link";
import { redirect } from "next/navigation";
import { FormulaireEcheance } from "@/components/formulaire-echeance";
import type { TypeEcheance } from "@/lib/echeances";
import { creerClientServeur } from "@/lib/supabase/server";
import { creerEcheance } from "../actions";

export const metadata = { title: "Ajouter une échéance" };

export default async function PageNouvelleEcheance({
  searchParams,
}: {
  searchParams: Promise<{ vehicule?: string; type?: string }>;
}) {
  const { vehicule, type } = await searchParams;
  const supabase = await creerClientServeur();
  const { data: compte } = await supabase.from("comptes").select("pays").maybeSingle<{ pays: string }>();
  const [{ data: vehicules }, { data: types }] = await Promise.all([
    supabase.from("vehicules").select("id, nom, immatriculation").is("archive_le", null).order("nom"),
    supabase
      .from("types_echeance")
      .select("code, libelle, periodicite_mois, aide, intervalle_km")
      .eq("pays", compte?.pays ?? "BJ")
      .order("ordre")
      .returns<TypeEcheance[]>(),
  ]);
  if (!vehicules?.length) redirect("/vehicules/nouveau");

  const vehiculeChoisi = vehicules.find((v) => v.id === vehicule)?.id;
  const retour = vehiculeChoisi ? `/vehicules/${vehiculeChoisi}` : "/echeances";

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <Link href={retour} className="lien text-sm">← Retour</Link>
      <h1 className="text-3xl font-extrabold">Ajouter une échéance</h1>
      <div className="carte">
        <FormulaireEcheance
          action={creerEcheance}
          types={types ?? []}
          vehicules={vehicules}
          valeurs={{ vehicule_id: vehiculeChoisi, type_code: types?.some((t) => t.code === type) ? type : undefined }}
          bouton="Ajouter l'échéance"
        />
      </div>
    </div>
  );
}
