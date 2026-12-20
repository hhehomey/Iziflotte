// Rapport mensuel au gestionnaire : envoyé en début de mois (jours 1 à 3, pour rattraper une tâche manquée),
// une seule fois par mois (réservation en base avant l'envoi, libérée si l'envoi échoue).
// Contenu : coûts du mois écoulé par véhicule, échéances en retard, échéances du mois qui commence.
// Testé dans rapport-mensuel.test.ts.
import { formaterFCFA } from "./argent";
import { ajouterMois, formaterDate } from "./dates";
import { echapperHtml } from "./alertes";

export const JOURS_ENVOI = 3;

export function moisDuRapport(aujourdhui: string): { mois: string; finMois: string; debutCourant: string; finCourant: string } | null {
  if (Number(aujourdhui.slice(8, 10)) > JOURS_ENVOI) return null;
  const debutCourant = `${aujourdhui.slice(0, 7)}-01`;
  const mois = ajouterMois(debutCourant, -1);
  const veille = (d: string) => new Date(Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, 0)).toISOString().slice(0, 10);
  return { mois, finMois: veille(debutCourant), debutCourant, finCourant: veille(ajouterMois(debutCourant, 1)) };
}

export function nomMois(mois: string): string {
  return new Date(`${mois}T12:00:00Z`).toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });
}

type Vehicule = { id: string; nom: string; immatriculation: string };
type Echeance = { id: string; vehicule_id: string; libelle: string; date_limite: string; montant_prevu: number | null };

export type DonneesRapport = {
  vehicules: Vehicule[];
  depenses: { vehicule_id: string; montant: number }[];
  echeances: Echeance[]; // échéances ouvertes
};

export function construireRapport(d: DonneesRapport, aujourdhui: string, urlApp: string) {
  const periode = moisDuRapport(aujourdhui)!;
  const couts = d.vehicules
    .map((v) => {
      const lignes = d.depenses.filter((x) => x.vehicule_id === v.id);
      for (const l of lignes) if (!Number.isSafeInteger(l.montant)) throw new Error("montant_invalide");
      return { v, total: lignes.reduce((s, l) => s + l.montant, 0), nombre: lignes.length };
    })
    .sort((a, b) => b.total - a.total || a.v.nom.localeCompare(b.v.nom, "fr"));
  const total = couts.reduce((s, c) => s + c.total, 0);
  const nomV = new Map(d.vehicules.map((v) => [v.id, v]));
  const visibles = d.echeances.filter((e) => nomV.has(e.vehicule_id));
  const retards = visibles.filter((e) => e.date_limite < aujourdhui).sort((a, b) => (a.date_limite < b.date_limite ? -1 : 1));
  const duMois = visibles.filter((e) => e.date_limite >= aujourdhui && e.date_limite <= periode.finCourant).sort((a, b) => (a.date_limite < b.date_limite ? -1 : 1));
  const aPrevoir = duMois.reduce((s, e) => s + (e.montant_prevu ?? 0), 0);
  const inconnus = duMois.filter((e) => e.montant_prevu === null).length;

  const moisEcoule = nomMois(periode.mois);
  const moisCourant = nomMois(periode.debutCourant);
  const sujet = `IziFlotte : votre bilan de ${moisEcoule}`;
  const montantEch = (e: Echeance) => (e.montant_prevu !== null ? formaterFCFA(e.montant_prevu) : "montant inconnu");
  const ligneEch = (e: Echeance) => `${e.libelle} · ${nomV.get(e.vehicule_id)!.nom} · ${formaterDate(e.date_limite)} · ${montantEch(e)}`;
  const texteAPrevoir = `${formaterFCFA(aPrevoir)}${inconnus ? ` + ${inconnus} montant${inconnus > 1 ? "s" : ""} inconnu${inconnus > 1 ? "s" : ""}` : ""}`;

  const texte = [
    "Bonjour,",
    "",
    `Voici le bilan de votre flotte pour ${moisEcoule}.`,
    "",
    `DÉPENSES DE ${moisEcoule.toUpperCase()} : ${formaterFCFA(total)}`,
    ...couts.map((c) => `- ${c.v.nom} (${c.v.immatriculation}) : ${formaterFCFA(c.total)}${c.nombre ? ` · ${c.nombre} dépense${c.nombre > 1 ? "s" : ""}` : ""}`),
    "",
    `EN RETARD : ${retards.length ? retards.length : "aucune échéance"}`,
    ...retards.map((e) => `- ${ligneEch(e)}`),
    "",
    `À PAYER EN ${moisCourant.toUpperCase()} : ${duMois.length ? texteAPrevoir : "aucune échéance"}`,
    ...duMois.map((e) => `- ${ligneEch(e)}`),
    "",
    `Ouvrir IziFlotte : ${urlApp}`,
    `Pour arrêter ce rapport : ${urlApp}/reglages`,
  ].join("\n");

  const titre = (t: string, couleur = "#12123A") => `<tr><td style="padding:20px 0 6px;font-size:13px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:${couleur}">${echapperHtml(t)}</td></tr>`;
  const ligne = (gauche: string, droite: string, sous = "") =>
    `<tr><td style="padding:8px 0;border-bottom:1px solid #E4E2DE"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="font-size:15px;color:#12123A"><strong>${echapperHtml(gauche)}</strong>${
      sous ? `<br><span style="font-size:13px;color:#5B5B6E">${echapperHtml(sous)}</span>` : ""
    }</td><td align="right" style="font-size:15px;font-weight:700;color:#12123A;white-space:nowrap">${echapperHtml(droite)}</td></tr></table></td></tr>`;
  const vide = (t: string) => `<tr><td style="padding:6px 0;font-size:14px;color:#5B5B6E">${echapperHtml(t)}</td></tr>`;
  const echHtml = (e: Echeance) => ligne(e.libelle, montantEch(e), `${nomV.get(e.vehicule_id)!.nom} · ${formaterDate(e.date_limite)}`);

  const html = `<!doctype html><html lang="fr"><body style="margin:0;background:#F6F5F3;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F5F3;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:20px;padding:24px">
<tr><td style="font-size:22px;font-weight:800;color:#12123A"><span style="color:#C2410C">Izi</span>Flotte</td></tr>
<tr><td style="padding-top:16px;font-size:16px;color:#12123A">Bonjour,<br>voici le bilan de votre flotte pour <strong>${echapperHtml(moisEcoule)}</strong>.</td></tr>
${titre(`Dépenses de ${moisEcoule}`)}
<tr><td style="font-size:30px;font-weight:800;color:#12123A;padding-bottom:4px">${echapperHtml(formaterFCFA(total))}</td></tr>
${couts.map((c) => ligne(c.v.nom, formaterFCFA(c.total), `${c.v.immatriculation}${c.nombre ? ` · ${c.nombre} dépense${c.nombre > 1 ? "s" : ""}` : ""}`)).join("")}
${titre(retards.length ? `En retard (${retards.length})` : "En retard", retards.length ? "#B91C1C" : "#12123A")}
${retards.length ? retards.map(echHtml).join("") : vide("Aucune échéance en retard. Bravo.")}
${titre(`À payer en ${moisCourant}`, duMois.length ? "#B45309" : "#12123A")}
${duMois.length ? `<tr><td style="font-size:15px;color:#12123A;padding-bottom:4px">Total prévu : <strong>${echapperHtml(texteAPrevoir)}</strong></td></tr>${duMois.map(echHtml).join("")}` : vide("Aucune échéance ce mois-ci.")}
<tr><td style="padding-top:22px"><a href="${echapperHtml(urlApp)}" style="display:inline-block;background:#C2410C;color:#ffffff;text-decoration:none;font-weight:700;padding:14px 22px;border-radius:14px">Ouvrir IziFlotte</a></td></tr>
<tr><td style="padding-top:20px;font-size:12px;color:#5B5B6E">Vous recevez ce rapport chaque début de mois. <a href="${echapperHtml(urlApp)}/reglages" style="color:#5B5B6E">Arrêter ce rapport</a>.</td></tr>
</table></td></tr></table></body></html>`;

  return { sujet, texte, html };
}

export type AccesRapport = {
  comptesAvecRapport(): Promise<{ id: string }[]>;
  donnees(id: string, debut: string, fin: string): Promise<DonneesRapport>;
  emailDe(id: string): Promise<string | null>;
  reserver(id: string, mois: string): Promise<boolean>;
  liberer(id: string, mois: string): Promise<void>;
  envoyer(message: { a: string; sujet: string; html: string; texte: string; cle: string }): Promise<void>;
};

export async function executerRapports(acces: AccesRapport, aujourdhui: string, urlApp: string) {
  const bilan = { envoyes: 0, echecs: 0 };
  const periode = moisDuRapport(aujourdhui);
  if (!periode) return bilan;
  for (const { id } of await acces.comptesAvecRapport()) {
    try {
      const d = await acces.donnees(id, periode.mois, periode.finMois);
      if (!d.vehicules.length) continue;
      const email = await acces.emailDe(id);
      if (!email) continue;
      if (!(await acces.reserver(id, periode.mois))) continue;
      const m = construireRapport(d, aujourdhui, urlApp);
      try {
        await acces.envoyer({ a: email, ...m, cle: `rapport-${id}-${periode.mois}` });
        bilan.envoyes++;
      } catch (e) {
        await acces.liberer(id, periode.mois);
        throw e;
      }
    } catch {
      bilan.echecs++;
    }
  }
  return bilan;
}
