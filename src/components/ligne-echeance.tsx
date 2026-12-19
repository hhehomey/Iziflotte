import Link from "next/link";
import { StatutEcheanceBadge } from "@/components/statut-echeance";
import { formaterFCFA } from "@/lib/argent";
import { formaterDate } from "@/lib/dates";
import { texteDelai } from "@/lib/echeances";
import { etatEcheance } from "@/lib/etat-echeance";
import { texteKilometrique, type Releve } from "@/lib/kilometrage";
import { formaterKilometrage } from "@/lib/vehicules";

export type EcheanceOuverte = {
  id: string;
  libelle: string;
  date_limite: string;
  montant_prevu: number | null;
  vehicule_id: string;
  km_limite?: number | null;
  vehicule?: { nom: string; immatriculation: string } | null;
};

export function LigneEcheance({
  e,
  aujourdhui,
  releves,
  avecVehicule = false,
}: {
  e: EcheanceOuverte;
  aujourdhui: string;
  releves?: Releve[];
  avecVehicule?: boolean;
}) {
  const { statut, km } = etatEcheance(e, releves, aujourdhui);
  return (
    <Link href={`/echeances/${e.id}`} className="flex items-start justify-between gap-3 py-3 hover:bg-fond/60">
      <div className="min-w-0">
        <p className="font-bold">{e.libelle}</p>
        {avecVehicule && e.vehicule && (
          <p className="truncate text-sm font-semibold text-gris">
            {e.vehicule.nom} · {e.vehicule.immatriculation}
          </p>
        )}
        <p className="text-sm text-gris">
          {formaterDate(e.date_limite)} · {texteDelai(e.date_limite, aujourdhui)}
        </p>
        {e.km_limite != null && (
          <p className="text-sm text-gris">
            ou à {formaterKilometrage(e.km_limite)}
            {km ? ` · ${texteKilometrique(km, formaterKilometrage)}` : " · notez le kilométrage pour suivre ce rappel"}
          </p>
        )}
      </div>
      <div className="flex flex-col items-end gap-1">
        <StatutEcheanceBadge statut={statut} />
        <span className="text-sm font-semibold">{e.montant_prevu !== null ? formaterFCFA(e.montant_prevu) : "Montant inconnu"}</span>
      </div>
    </Link>
  );
}
