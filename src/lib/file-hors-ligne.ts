// File d'attente des dépenses saisies sans réseau, gardée dans le téléphone (IndexedDB).
// Chaque dépense porte une clé créée sur le téléphone (cle_client) : renvoyée deux fois, elle n'est enregistrée qu'une fois.

export type DepenseEnAttente = {
  cle_client: string;
  utilisateur: string;
  vehicule_id: string;
  vehicule_nom: string;
  categorie: string;
  montant: string;
  date_depense: string;
  libelle: string;
  kilometrage: string;
  justificatif: Blob | null;
  cree_le: string;
  erreur?: string;
};

export type VehiculeMemorise = { id: string; nom: string; immatriculation: string };

const BASE = "iziflotte";
const MAGASIN = "depenses_en_attente";
const CLE_VEHICULES = "iziflotte:vehicules";
const CLE_UTILISATEUR = "iziflotte:utilisateur";

function ouvrir(): Promise<IDBDatabase> {
  return new Promise((ok, ko) => {
    const r = indexedDB.open(BASE, 1);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains(MAGASIN)) r.result.createObjectStore(MAGASIN, { keyPath: "cle_client" });
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
}

async function transaction<T>(mode: IDBTransactionMode, faire: (m: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await ouvrir();
  return new Promise((ok, ko) => {
    const t = db.transaction(MAGASIN, mode);
    const r = faire(t.objectStore(MAGASIN));
    t.oncomplete = () => {
      db.close();
      ok(r.result);
    };
    t.onerror = () => {
      db.close();
      ko(t.error);
    };
  });
}

export function mettreEnAttente(d: DepenseEnAttente) {
  return transaction("readwrite", (m) => m.put(d));
}

export function listerEnAttente(): Promise<DepenseEnAttente[]> {
  return transaction("readonly", (m) => m.getAll() as IDBRequest<DepenseEnAttente[]>);
}

export function retirerDeLAttente(cle: string) {
  return transaction("readwrite", (m) => m.delete(cle));
}

export function versFormData(d: DepenseEnAttente): FormData {
  const f = new FormData();
  f.set("cle_client", d.cle_client);
  f.set("vehicule_id", d.vehicule_id);
  f.set("categorie", d.categorie);
  f.set("montant", d.montant);
  f.set("date_depense", d.date_depense);
  f.set("libelle", d.libelle);
  f.set("kilometrage", d.kilometrage);
  if (d.justificatif) f.set("justificatif", new File([d.justificatif], "recu.jpg", { type: "image/jpeg" }));
  return f;
}

// Liste des véhicules gardée dans le téléphone pour pouvoir saisir sans réseau.
export function memoriserVehicules(utilisateur: string, vehicules: VehiculeMemorise[]) {
  try {
    localStorage.setItem(CLE_UTILISATEUR, utilisateur);
    localStorage.setItem(CLE_VEHICULES, JSON.stringify({ utilisateur, vehicules }));
  } catch {
    // stockage indisponible (navigation privée) : la saisie hors ligne ne sera simplement pas proposée
  }
}

export function vehiculesMemorises(): { utilisateur: string; vehicules: VehiculeMemorise[] } | null {
  try {
    const brut = localStorage.getItem(CLE_VEHICULES);
    if (!brut) return null;
    const v = JSON.parse(brut);
    return typeof v?.utilisateur === "string" && Array.isArray(v?.vehicules) ? v : null;
  } catch {
    return null;
  }
}

export function oublierVehicules() {
  try {
    localStorage.removeItem(CLE_VEHICULES);
    localStorage.removeItem(CLE_UTILISATEUR);
  } catch {
    // rien à faire
  }
}

export type ResultatEnvoi = { envoyees: number; restantes: number; probleme?: "non_connecte" | "reseau" };

// Envoie les dépenses en attente de l'utilisateur connecté. S'arrête au premier souci de réseau.
export async function envoyerEnAttente(utilisateur: string, envoyer: typeof fetch = fetch): Promise<ResultatEnvoi> {
  const liste = (await listerEnAttente()).filter((d) => d.utilisateur === utilisateur);
  let envoyees = 0;
  for (const d of liste) {
    let reponse: Response;
    try {
      reponse = await envoyer("/api/depenses-hors-ligne", { method: "POST", body: versFormData(d), credentials: "same-origin" });
    } catch {
      return { envoyees, restantes: liste.length - envoyees, probleme: "reseau" };
    }
    if (reponse.status === 401) return { envoyees, restantes: liste.length - envoyees, probleme: "non_connecte" };
    if (reponse.ok) {
      await retirerDeLAttente(d.cle_client);
      envoyees++;
    } else {
      const corps = await reponse.json().catch(() => ({}));
      await mettreEnAttente({ ...d, erreur: typeof corps?.erreur === "string" ? corps.erreur : "Envoi refusé." });
    }
  }
  return { envoyees, restantes: liste.length - envoyees };
}
