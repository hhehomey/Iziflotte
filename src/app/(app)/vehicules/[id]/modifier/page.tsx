import Link from "next/link";
import { notFound } from "next/navigation";
import { FormulaireVehicule } from "@/components/formulaire-vehicule";
import { creerClientServeur } from "@/lib/supabase/server";
import { modifierVehicule } from "../../actions";

export const metadata = { title: "Modifier le véhicule" };

export default async function PageModifierVehicule({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await creerClientServeur();
  const { data: v } = await supabase
    .from("vehicules")
    .select("id, nom, immatriculation, marque, modele, annee, carburant, statut")
    .eq("id", id)
    .is("archive_le", null)
    .maybeSingle();
  if (!v) notFound();

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <Link href={`/vehicules/${id}`} className="lien text-sm">← {v.nom}</Link>
      <h1 className="text-3xl font-extrabold">Modifier le véhicule</h1>
      <div className="carte">
        <FormulaireVehicule action={modifierVehicule.bind(null, id)} valeurs={v} bouton="Enregistrer les modifications" />
      </div>
    </div>
  );
}
