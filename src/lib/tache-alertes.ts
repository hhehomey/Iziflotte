// Tâche quotidienne des alertes : pour chaque gestionnaire, calcule les alertes du jour, les réserve en base
// (contrainte unique = jamais de doublon, même si la tâche tourne deux fois en même temps), envoie UN e-mail
// récapitulatif, puis libère la réservation si l'envoi échoue (elle sera retentée le lendemain).
// Les accès à la base et à Resend sont injectés : testé sans réseau dans tache-alertes.test.ts.
import { alertesDuJour, construireEmail, DELAIS_PAR_DEFAUT, type LigneAlerte } from "./alertes";
import { etatKilometrique, type Releve } from "./kilometrage";

export type Compte = { id: string; delais_alerte: number[] | null };
export type EcheanceOuverte = {
  id: string;
  vehicule_id: string;
  libelle: string;
  date_limite: string;
  montant_prevu: number | null;
  km_limite: number | null;
  vehicule: { nom: string; immatriculation: string };
};
export type Reservation = { proprietaire: string; echeance_id: string; palier: string };

export type Acces = {
  comptesAvecAlertes(): Promise<Compte[]>;
  donneesCompte(id: string): Promise<{ echeances: EcheanceOuverte[]; releves: (Releve & { vehicule_id: string })[]; deja: Reservation[] }>;
  emailDe(id: string): Promise<string | null>;
  // Renvoie uniquement les lignes réellement réservées (celles qui n'existaient pas déjà).
  reserver(lignes: Reservation[]): Promise<Reservation[]>;
  liberer(lignes: Reservation[]): Promise<void>;
  envoyer(message: { a: string; sujet: string; html: string; texte: string; cle: string }): Promise<void>;
};

export type Bilan = { comptes: number; emails: number; alertes: number; echecs: number };

export async function executerAlertes(acces: Acces, aujourdhui: string, urlApp: string): Promise<Bilan> {
  const bilan: Bilan = { comptes: 0, emails: 0, alertes: 0, echecs: 0 };
  for (const compte of await acces.comptesAvecAlertes()) {
    bilan.comptes++;
    try {
      const r = await traiterCompte(acces, compte, aujourdhui, urlApp);
      if (r) {
        bilan.emails++;
        bilan.alertes += r;
      }
    } catch {
      // Un compte en erreur ne bloque pas les autres ; aucune donnée n'est journalisée.
      bilan.echecs++;
    }
  }
  return bilan;
}

async function traiterCompte(acces: Acces, compte: Compte, aujourdhui: string, urlApp: string): Promise<number> {
  const { echeances, releves, deja } = await acces.donneesCompte(compte.id);
  const delais = compte.delais_alerte?.length ? compte.delais_alerte : DELAIS_PAR_DEFAUT;

  const dejaParEcheance = new Map<string, Set<string>>();
  for (const d of deja) {
    const s = dejaParEcheance.get(d.echeance_id) ?? new Set<string>();
    s.add(d.palier);
    dejaParEcheance.set(d.echeance_id, s);
  }
  const relevesVehicule = new Map<string, Releve[]>();
  for (const r of releves) {
    const l = relevesVehicule.get(r.vehicule_id) ?? [];
    l.push({ kilometrage: r.kilometrage, releve_le: r.releve_le });
    relevesVehicule.set(r.vehicule_id, l);
  }

  const aReserver: Reservation[] = [];
  const lignes = new Map<string, LigneAlerte>();
  for (const e of echeances) {
    const km = e.km_limite !== null ? etatKilometrique(e.km_limite, relevesVehicule.get(e.vehicule_id) ?? [], aujourdhui) : null;
    const a = alertesDuJour({ date_limite: e.date_limite, km }, aujourdhui, delais, dejaParEcheance.get(e.id) ?? new Set());
    if (!a) continue;
    aReserver.push(...a.paliers.map((palier) => ({ proprietaire: compte.id, echeance_id: e.id, palier })));
    lignes.set(e.id, {
      vehicule: e.vehicule.nom,
      immatriculation: e.vehicule.immatriculation,
      libelle: e.libelle,
      date_limite: e.date_limite,
      montant_prevu: e.montant_prevu,
      raisons: a.raisons,
      retard: a.paliers.includes("retard") || a.paliers.includes("km_retard"),
      lien: `${urlApp}/echeances/${e.id}`,
    });
  }
  if (!aReserver.length) return 0;

  const email = await acces.emailDe(compte.id);
  if (!email) return 0;

  const reservees = await acces.reserver(aReserver);
  const echeancesReservees = new Set(reservees.map((r) => r.echeance_id));
  const aEnvoyer = [...lignes.entries()].filter(([id]) => echeancesReservees.has(id)).map(([, l]) => l);
  if (!aEnvoyer.length) return 0; // une autre exécution s'en est déjà chargée

  aEnvoyer.sort((x, y) => Number(y.retard) - Number(x.retard) || (x.date_limite < y.date_limite ? -1 : 1));
  const message = construireEmail(aEnvoyer, urlApp);
  try {
    await acces.envoyer({ a: email, ...message, cle: `alertes-${compte.id}-${aujourdhui}` });
  } catch (e) {
    await acces.liberer(reservees);
    throw e;
  }
  return aEnvoyer.length;
}
