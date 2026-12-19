import Link from "next/link";
import { StatutEcheanceBadge } from "@/components/statut-echeance";
import { formaterFCFA } from "@/lib/argent";
import { formaterDate } from "@/lib/dates";
import { statutEcheance, texteDelai } from "@/lib/echeances";

export type EcheanceOuverte = {
  id: string;
  libelle: string;
  date_limite: string;
  montant_prevu: number | null;
  vehicule?: { nom: string; immatriculation: string } | null;
};

export function LigneEcheance({ e, aujourdhui, avecVehicule = false }: { e: EcheanceOuverte; aujourdhui: string; avecVehicule?: boolean }) {
  const statut = statutEcheance(e.date_limite, aujourdhui);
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
      </div>
      <div className="flex flex-col items-end gap-1">
        <StatutEcheanceBadge statut={statut} />
        <span className="text-sm font-semibold">{e.montant_prevu !== null ? formaterFCFA(e.montant_prevu) : "Montant inconnu"}</span>
      </div>
    </Link>
  );
}
