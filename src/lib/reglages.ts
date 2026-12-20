// Moments proposés pour les alertes (jours avant la date limite). Testé dans reglages.test.ts.
export const DELAIS_PROPOSES = [60, 30, 15, 7, 3, 1, 0] as const;

export function libelleDelai(d: number): string {
  if (d === 0) return "Le jour même";
  if (d === 1) return "La veille";
  return `${d} jours avant`;
}

// Ne garde que les délais proposés, sans doublon, du plus lointain au plus proche. Null si aucun.
export function lireDelais(valeurs: string[]): number[] | null {
  const ok = new Set<number>();
  for (const v of valeurs) {
    const n = Number(v);
    if ((DELAIS_PROPOSES as readonly number[]).includes(n)) ok.add(n);
  }
  return ok.size ? [...ok].sort((a, b) => b - a) : null;
}
