// Montants en FCFA : toujours des entiers (le FCFA n'a pas de centimes), jamais de flottants.
// Affichage : séparateur de milliers par espace insécable, suivi de « FCFA » en toutes lettres.

export function estMontantValide(montant: unknown): montant is number {
  return typeof montant === "number" && Number.isSafeInteger(montant);
}

export function formaterFCFA(montant: number): string {
  if (!estMontantValide(montant)) {
    throw new Error(`Montant FCFA invalide (entier attendu) : ${String(montant)}`);
  }
  const signe = montant < 0 ? "−" : "";
  const chiffres = Math.abs(montant)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, "\u202F");
  return `${signe}${chiffres}\u00A0FCFA`;
}

// Lit un montant saisi (« 485 000 », « 485000 », « 485.000 ») et renvoie un entier, ou null si invalide.
export function lireMontantSaisi(saisie: string): number | null {
  const nettoye = saisie.replace(/[\s\u00A0\u202F.]/g, "").replace(/fcfa$/i, "");
  if (!/^\d{1,13}$/.test(nettoye)) return null;
  const valeur = Number(nettoye);
  return Number.isSafeInteger(valeur) ? valeur : null;
}
