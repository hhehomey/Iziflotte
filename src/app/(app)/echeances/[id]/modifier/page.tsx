import Link from "next/link";
import { notFound } from "next/navigation";
import { FormulaireEcheance } from "@/components/formulaire-echeance";
import type { TypeEcheance } from "@/lib/echeances";
import { creerClientServeur } from "@/lib/supabase/server";
import { modifierEcheance } from "../../actions";

export const metadata = { title: "Modifier l'échéance" };

export default async function PageModifierEcheance({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await creerClientServeur();
  const { data: compte } = await supabase.from("comptes").select("pays").maybeSingle<{ pays: string }>();
  const [{ data: e }, { data: vehicules }, { data: types }] = await Promise.all([
    supabase
      .from("echeances")
      .select("id, vehicule_id, type_code, libelle, date_limite, montant_prevu, reference, periodicite_mois, km_limite, intervalle_km")
      .eq("id", id)
      .eq("statut", "ouverte")
      .maybeSingle(),
    supabase.from("vehicules").select("id, nom, immatriculation").is("archive_le", null).order("nom"),
    supabase
      .from("types_echeance")
      .select("code, libelle, periodicite_mois, aide, intervalle_km")
      .eq("pays", compte?.pays ?? "BJ")
      .order("ordre")
      .returns<TypeEcheance[]>(),
  ]);
  if (!e || !vehicules) notFound();

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <Link href={`/echeances/${id}`} className="lien text-sm">← {e.libelle}</Link>
      <h1 className="text-3xl font-extrabold">Modifier l&apos;échéance</h1>
      <div className="carte">
        <FormulaireEcheance
          action={modifierEcheance.bind(null, id)}
          types={types ?? []}
          vehicules={vehicules}
          valeurs={e}
          bouton="Enregistrer les modifications"
        />
      </div>
    </div>
  );
}
