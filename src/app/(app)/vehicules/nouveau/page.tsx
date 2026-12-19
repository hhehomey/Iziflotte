import Link from "next/link";
import { FormulaireVehicule } from "@/components/formulaire-vehicule";
import { creerVehicule } from "../actions";

export const metadata = { title: "Ajouter un véhicule" };

export default function PageNouveauVehicule() {
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <Link href="/vehicules" className="lien text-sm">← Véhicules</Link>
      <h1 className="text-3xl font-extrabold">Ajouter un véhicule</h1>
      <div className="carte">
        <FormulaireVehicule action={creerVehicule} avecKilometrage bouton="Ajouter le véhicule" />
      </div>
    </div>
  );
}
