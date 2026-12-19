import { STATUTS, type Statut } from "@/lib/vehicules";

// Toujours écrit en toutes lettres, jamais la couleur seule.
const STYLES: Record<Statut, string> = {
  en_service: "bg-statut-okFond text-statut-ok",
  en_panne: "bg-statut-retardFond text-statut-retard",
  vendu: "bg-fond text-gris",
};

export function StatutVehicule({ statut, archive }: { statut: Statut; archive?: boolean }) {
  if (archive) {
    return <span className="inline-block rounded-full bg-fond px-3 py-1 text-xs font-bold text-gris">Archivé</span>;
  }
  return <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${STYLES[statut]}`}>{STATUTS[statut]}</span>;
}
