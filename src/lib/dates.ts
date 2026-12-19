// Dates « calendaires » (AAAA-MM-JJ), sans heure : on calcule en UTC pour éviter les décalages de fuseau.

// Date du jour au Bénin (UTC+1, sans heure d'été).
export function aujourdhuiBenin(maintenant: Date = new Date()): string {
  return new Date(maintenant.getTime() + 60 * 60 * 1000).toISOString().slice(0, 10);
}

function versUTC(date: string): number {
  const [a, m, j] = date.split("-").map(Number);
  return Date.UTC(a, m - 1, j);
}

export function ecartJours(de: string, a: string): number {
  return Math.round((versUTC(a) - versUTC(de)) / 86_400_000);
}

export function ajouterJours(date: string, jours: number): string {
  return new Date(versUTC(date) + jours * 86_400_000).toISOString().slice(0, 10);
}

// Comme Postgres : 31 janvier + 1 mois = 28 (ou 29) février.
export function ajouterMois(date: string, mois: number): string {
  const [a, m, j] = date.split("-").map(Number);
  const total = a * 12 + (m - 1) + mois;
  const annee = Math.floor(total / 12);
  const moisCible = total - annee * 12;
  const dernierJour = new Date(Date.UTC(annee, moisCible + 1, 0)).getUTCDate();
  return new Date(Date.UTC(annee, moisCible, Math.min(j, dernierJour))).toISOString().slice(0, 10);
}

export function estDateValide(texte: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texte)) return false;
  const d = new Date(`${texte}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texte;
}

const FORMAT_LONG = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function formaterDate(date: string): string {
  return FORMAT_LONG.format(new Date(`${date}T00:00:00Z`));
}
