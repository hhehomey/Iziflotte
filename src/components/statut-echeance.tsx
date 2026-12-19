import { LIBELLES_STATUT, type StatutEcheance } from "@/lib/echeances";

// Toujours écrit en toutes lettres (jamais la couleur seule). Ambre pour « à venir », jamais l'orange de la marque.
const STYLES: Record<StatutEcheance, string> = {
  en_retard: "bg-statut-retardFond text-statut-retard",
  a_venir: "bg-statut-bientotFond text-statut-bientot",
  a_jour: "bg-statut-okFond text-statut-ok",
};

export function StatutEcheanceBadge({ statut }: { statut: StatutEcheance }) {
  return (
    <span className={`inline-block shrink-0 rounded-full px-3 py-1 text-xs font-bold ${STYLES[statut]}`}>
      {LIBELLES_STATUT[statut]}
    </span>
  );
}
