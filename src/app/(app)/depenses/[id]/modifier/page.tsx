import Link from "next/link";
import { notFound } from "next/navigation";
import { FormulaireDepense } from "@/components/formulaire-depense";
import { aujourdhuiBenin } from "@/lib/dates";
import { liensPhotos } from "@/lib/photos";
import { creerClientServeur } from "@/lib/supabase/server";
import { modifierDepense } from "../../actions";

export const metadata = { title: "Modifier la dépense" };

export default async function PageModifierDepense({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await creerClientServeur();
  const [{ data: d }, { data: vehicules }, { data: echeance }] = await Promise.all([
    supabase.from("depenses").select("id, vehicule_id, date_depense, libelle, montant, categorie, kilometrage, justificatif_chemin").eq("id", id).maybeSingle(),
    supabase.from("vehicules").select("id, nom, immatriculation").order("nom"),
    supabase.from("echeances").select("id").eq("depense_id", id).maybeSingle(),
  ]);
  if (!d || !vehicules || echeance) notFound();
  const recu = d.justificatif_chemin ? (await liensPhotos(supabase, [d.justificatif_chemin])).get(d.justificatif_chemin) : null;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <Link href={`/depenses/${id}`} className="lien text-sm">← {d.libelle}</Link>
      <h1 className="text-3xl font-extrabold">Modifier la dépense</h1>
      <div className="carte">
        <FormulaireDepense
          action={modifierDepense.bind(null, id)}
          vehicules={vehicules}
          aujourdhui={aujourdhuiBenin()}
          valeurs={d}
          justificatifActuel={recu}
          bouton="Enregistrer les modifications"
        />
      </div>
    </div>
  );
}
