// État complet d'une échéance : par date, et par kilométrage quand elle en a un (le premier atteint).
import { statutEcheance, type StatutEcheance } from "./echeances";
import { etatKilometrique, statutLePlusUrgent, type EtatKilometrique, type Releve } from "./kilometrage";

export function etatEcheance(
  e: { date_limite: string; km_limite?: number | null },
  releves: Releve[] | undefined,
  aujourdhui: string,
): { statut: StatutEcheance; km: EtatKilometrique | null } {
  const parDate = statutEcheance(e.date_limite, aujourdhui);
  const km = e.km_limite != null ? etatKilometrique(e.km_limite, releves ?? [], aujourdhui) : null;
  return { statut: statutLePlusUrgent(parDate, km?.statut), km };
}
