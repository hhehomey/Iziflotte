// Alertes par e-mail : quelles alertes envoyer aujourd'hui, et contenu de l'e-mail. Testé dans alertes.test.ts.
// Règles : 30, 15 et 7 jours avant (délais modifiables), le jour même, puis une fois en cas de retard ;
// pour la vidange, une alerte à l'approche du kilométrage et une au dépassement.
// Jamais deux fois la même alerte pour une échéance (on enregistre chaque palier envoyé).
import { formaterFCFA } from "./argent";
import { ecartJours, formaterDate } from "./dates";
import type { EtatKilometrique } from "./kilometrage";

export const DELAIS_PAR_DEFAUT = [30, 15, 7, 0];

export type AlerteDuJour = { paliers: string[]; raisons: string[] };

export function alertesDuJour(
  e: { date_limite: string; km: EtatKilometrique | null },
  aujourdhui: string,
  delais: number[],
  deja: Set<string>,
): AlerteDuJour | null {
  const paliers: string[] = [];
  const raisons: string[] = [];
  const reste = ecartJours(aujourdhui, e.date_limite);
  const delaisTries = [...new Set(delais)].filter((d) => Number.isInteger(d) && d >= 0).sort((a, b) => b - a);

  if (reste < 0) {
    if (!deja.has("retard")) {
      paliers.push("retard", ...delaisTries.map((d) => `j${d}`).filter((p) => !deja.has(p)));
      raisons.push(reste === -1 ? "Date limite dépassée d'un jour" : `Date limite dépassée de ${-reste} jours`);
    }
  } else {
    // Délais déjà atteints aujourd'hui ; on n'envoie que le plus proche (si la tâche n'a pas tourné
    // plusieurs jours, on évite d'envoyer trois alertes d'un coup) et on marque les autres comme passés.
    const atteints = delaisTries.filter((d) => reste <= d);
    if (atteints.length) {
      const plusProche = Math.min(...atteints);
      if (!deja.has(`j${plusProche}`)) {
        paliers.push(...atteints.map((d) => `j${d}`).filter((p) => !deja.has(p)));
        raisons.push(reste === 0 ? "Date limite aujourd'hui" : reste === 1 ? "Date limite demain" : `Date limite dans ${reste} jours`);
      }
    }
  }

  if (e.km) {
    const environ = e.km.estime ? "environ " : "";
    if (e.km.statut === "en_retard" && !deja.has("km_retard")) {
      paliers.push("km_retard", ...(deja.has("km_bientot") ? [] : ["km_bientot"]));
      raisons.push(`Kilométrage dépassé de ${environ}${(-e.km.reste).toLocaleString("fr-FR")} km`);
    } else if (e.km.statut === "a_venir" && !deja.has("km_bientot")) {
      paliers.push("km_bientot");
      raisons.push(`Encore ${environ}${e.km.reste.toLocaleString("fr-FR")} km avant la limite`);
    }
  }

  return paliers.length ? { paliers, raisons } : null;
}

export type LigneAlerte = {
  vehicule: string;
  immatriculation: string;
  libelle: string;
  date_limite: string;
  montant_prevu: number | null;
  raisons: string[];
  retard: boolean;
  lien: string;
};

export function echapperHtml(texte: string): string {
  return texte.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function construireEmail(lignes: LigneAlerte[], urlApp: string): { sujet: string; html: string; texte: string } {
  const enRetard = lignes.filter((l) => l.retard).length;
  const sujet =
    enRetard > 0
      ? `IziFlotte : ${enRetard} échéance${enRetard > 1 ? "s" : ""} en retard`
      : `IziFlotte : ${lignes.length} échéance${lignes.length > 1 ? "s" : ""} à préparer`;

  const texte = [
    "Bonjour,",
    "",
    "Voici les échéances de votre flotte à surveiller :",
    "",
    ...lignes.flatMap((l) => [
      `- ${l.libelle} · ${l.vehicule} (${l.immatriculation})`,
      `  ${l.raisons.join(" · ")} · date limite : ${formaterDate(l.date_limite)}${l.montant_prevu !== null ? ` · prévu : ${formaterFCFA(l.montant_prevu)}` : ""}`,
      `  ${l.lien}`,
    ]),
    "",
    `Ouvrir IziFlotte : ${urlApp}`,
    "",
    `Pour changer les délais ou arrêter ces e-mails : ${urlApp}/reglages`,
  ].join("\n");

  const lignesHtml = lignes
    .map((l) => {
      const couleur = l.retard ? "#B91C1C" : "#B45309";
      const fond = l.retard ? "#FEE2E2" : "#FEF3C7";
      const etat = l.retard ? "En retard" : "À venir";
      return `<tr><td style="padding:14px 0;border-bottom:1px solid #E4E2DE">
<div style="font-weight:700;font-size:16px;color:#12123A">${echapperHtml(l.libelle)}
<span style="display:inline-block;margin-left:6px;padding:2px 10px;border-radius:999px;background:${fond};color:${couleur};font-size:12px;font-weight:700">${etat}</span></div>
<div style="color:#5B5B6E;font-size:14px;margin-top:2px">${echapperHtml(l.vehicule)} · ${echapperHtml(l.immatriculation)}</div>
<div style="color:#12123A;font-size:14px;margin-top:6px">${l.raisons.map(echapperHtml).join(" · ")} · date limite : ${echapperHtml(formaterDate(l.date_limite))}${
        l.montant_prevu !== null ? ` · prévu : ${echapperHtml(formaterFCFA(l.montant_prevu))}` : ""
      }</div>
<div style="margin-top:8px"><a href="${echapperHtml(l.lien)}" style="color:#C2410C;font-weight:700;font-size:14px">Voir l'échéance</a></div>
</td></tr>`;
    })
    .join("");

  const html = `<!doctype html><html lang="fr"><body style="margin:0;background:#F6F5F3;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F5F3;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:20px;padding:24px">
<tr><td style="font-size:22px;font-weight:800;color:#12123A"><span style="color:#C2410C">Izi</span>Flotte</td></tr>
<tr><td style="padding-top:16px;font-size:16px;color:#12123A">Bonjour,<br>voici les échéances de votre flotte à surveiller :</td></tr>
<tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${lignesHtml}</table></td></tr>
<tr><td style="padding-top:20px"><a href="${echapperHtml(urlApp)}" style="display:inline-block;background:#C2410C;color:#ffffff;text-decoration:none;font-weight:700;padding:14px 22px;border-radius:14px">Ouvrir IziFlotte</a></td></tr>
<tr><td style="padding-top:20px;font-size:12px;color:#5B5B6E">Vous recevez cet e-mail car les alertes sont activées sur votre compte IziFlotte.
<a href="${echapperHtml(urlApp)}/reglages" style="color:#5B5B6E">Changer les délais ou arrêter ces e-mails</a>.</td></tr>
</table></td></tr></table></body></html>`;

  return { sujet, html, texte };
}
