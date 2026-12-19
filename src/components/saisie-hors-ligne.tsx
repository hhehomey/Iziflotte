"use client";

import { useCallback, useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { formaterFCFA, lireMontantSaisi } from "@/lib/argent";
import { compresserPhoto } from "@/lib/compression-image";
import { aujourdhuiBenin, estDateValide, formaterDate } from "@/lib/dates";
import { CATEGORIES } from "@/lib/depenses";
import {
  envoyerEnAttente,
  listerEnAttente,
  mettreEnAttente,
  retirerDeLAttente,
  vehiculesMemorises,
  type DepenseEnAttente,
  type VehiculeMemorise,
} from "@/lib/file-hors-ligne";
import { lireKilometrage } from "@/lib/vehicules";

export function SaisieHorsLigne() {
  const [memoire, setMemoire] = useState<{ utilisateur: string; vehicules: VehiculeMemorise[] } | null | undefined>(undefined);
  const [attente, setAttente] = useState<DepenseEnAttente[]>([]);
  const [enLigne, setEnLigne] = useState(true);
  const [message, setMessage] = useState<{ type: "ok" | "erreur" | "info"; texte: string } | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [aujourdhui, setAujourdhui] = useState("");

  const rafraichir = useCallback(async () => {
    const m = vehiculesMemorises();
    setMemoire(m);
    if (m) setAttente((await listerEnAttente()).filter((d) => d.utilisateur === m.utilisateur));
  }, []);

  const envoyer = useCallback(async () => {
    const m = vehiculesMemorises();
    if (!m || !navigator.onLine) return;
    const r = await envoyerEnAttente(m.utilisateur);
    if (r.envoyees) setMessage({ type: "ok", texte: `${r.envoyees} dépense${r.envoyees > 1 ? "s envoyées" : " envoyée"}.` });
    if (r.probleme === "reseau" && r.restantes) setMessage({ type: "info", texte: "Dépense bien gardée dans le téléphone. IziFlotte ne répond pas encore : envoi automatique au retour du réseau." });
    if (r.probleme === "non_connecte") setMessage({ type: "erreur", texte: "Reconnectez-vous à IziFlotte pour envoyer vos dépenses." });
    await rafraichir();
  }, [rafraichir]);

  useEffect(() => {
    setAujourdhui(aujourdhuiBenin());
    setEnLigne(navigator.onLine);
    rafraichir();
    const enLigneMaintenant = () => {
      setEnLigne(true);
      envoyer();
    };
    const horsLigne = () => setEnLigne(false);
    window.addEventListener("online", enLigneMaintenant);
    window.addEventListener("offline", horsLigne);
    if (navigator.onLine) envoyer();
    return () => {
      window.removeEventListener("online", enLigneMaintenant);
      window.removeEventListener("offline", horsLigne);
    };
  }, [rafraichir, envoyer]);

  async function enregistrer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!memoire) return;
    const formulaire = e.currentTarget; // à garder : React vide l'événement après le premier « await »
    const f = new FormData(formulaire);
    const vehicule = memoire.vehicules.find((v) => v.id === f.get("vehicule_id"));
    const montant = String(f.get("montant") ?? "");
    const km = String(f.get("kilometrage") ?? "").trim();
    const date = String(f.get("date_depense") ?? "");
    const categorie = String(f.get("categorie") ?? "");
    if (!vehicule) return setMessage({ type: "erreur", texte: "Choisissez le véhicule." });
    if (!(categorie in CATEGORIES)) return setMessage({ type: "erreur", texte: "Choisissez le type de dépense." });
    const valeur = lireMontantSaisi(montant);
    if (!valeur) return setMessage({ type: "erreur", texte: "Saisissez le montant en FCFA (par exemple 35 000)." });
    if (!estDateValide(date) || date > aujourdhui) return setMessage({ type: "erreur", texte: "Date invalide." });
    if (km && lireKilometrage(km) === null) return setMessage({ type: "erreur", texte: "Kilométrage invalide." });

    setEnCours(true);
    let justificatif: Blob | null = null;
    const photo = f.get("justificatif");
    if (photo instanceof File && photo.size > 0) {
      try {
        justificatif = await compresserPhoto(photo);
      } catch {
        justificatif = null;
      }
    }
    await mettreEnAttente({
      cle_client: crypto.randomUUID(),
      utilisateur: memoire.utilisateur,
      vehicule_id: vehicule.id,
      vehicule_nom: vehicule.nom,
      categorie,
      montant: String(valeur),
      date_depense: date,
      libelle: String(f.get("libelle") ?? "").trim(),
      kilometrage: km,
      justificatif,
      cree_le: new Date().toISOString(),
    });
    formulaire.reset();
    setEnCours(false);
    setMessage({ type: "ok", texte: "Dépense gardée dans le téléphone. Elle sera envoyée dès le retour du réseau." });
    await rafraichir();
    if (navigator.onLine) envoyer();
  }

  return (
    <main className="mx-auto max-w-xl space-y-5 px-4 py-6">
      <div className="flex items-center justify-between gap-3">
        <Logo hauteur={30} />
        {/* Lien classique voulu : recharge la page entière (réseau requis), au lieu d'une navigation interne. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="lien text-sm">Retour à l&apos;application</a>
      </div>

      <div className={`rounded-2xl p-3 font-semibold ${enLigne ? "bg-statut-okFond text-statut-ok" : "bg-statut-bientotFond text-statut-bientot"}`} role="status">
        {enLigne ? "Réseau détecté : vos dépenses en attente seront envoyées." : "Pas de réseau : vous pouvez quand même noter vos dépenses."}
      </div>

      <h1 className="text-3xl font-extrabold">Noter une dépense</h1>

      {memoire === null && (
        <p className="carte">Ouvrez une première fois IziFlotte avec du réseau : vos véhicules seront alors gardés dans le téléphone pour la saisie sans réseau.</p>
      )}

      {memoire && memoire.vehicules.length > 0 && (
        <form onSubmit={enregistrer} className="carte space-y-4" noValidate>
          <div>
            <label htmlFor="vehicule_id" className="etiquette">Véhicule</label>
            <select id="vehicule_id" name="vehicule_id" className="champ">
              {memoire.vehicules.map((v) => (
                <option key={v.id} value={v.id}>{v.nom} · {v.immatriculation}</option>
              ))}
            </select>
          </div>
          <fieldset>
            <legend className="etiquette">Type de dépense</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Object.entries(CATEGORIES).map(([code, libelle]) => (
                <label key={code} className="flex min-h-[48px] cursor-pointer items-center gap-2 rounded-2xl border border-bordure bg-white px-3 font-semibold has-[:checked]:border-orange-700 has-[:checked]:bg-orange-50">
                  <input type="radio" name="categorie" value={code} defaultChecked={code === "carburant"} className="h-4 w-4 accent-orange-700" />
                  {libelle}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="montant" className="etiquette">Montant (FCFA)</label>
              <input id="montant" name="montant" inputMode="numeric" placeholder="Ex. : 35 000" className="champ text-lg font-bold" />
            </div>
            <div>
              <label htmlFor="date_depense" className="etiquette">Date</label>
              <input id="date_depense" name="date_depense" type="date" max={aujourdhui} defaultValue={aujourdhui} key={aujourdhui} className="champ" />
            </div>
          </div>
          <div>
            <label htmlFor="libelle" className="etiquette">Détail <span className="font-normal text-gris">(facultatif)</span></label>
            <input id="libelle" name="libelle" maxLength={120} placeholder="Ex. : Plein gasoil" className="champ" />
          </div>
          <div>
            <label htmlFor="kilometrage" className="etiquette">Kilométrage <span className="font-normal text-gris">(facultatif)</span></label>
            <input id="kilometrage" name="kilometrage" inputMode="numeric" placeholder="Ex. : 125 400" className="champ" />
          </div>
          <div>
            <label className="bouton-secondaire cursor-pointer">
              Photographier le reçu (facultatif)
              <input type="file" name="justificatif" accept="image/*" className="sr-only" />
            </label>
          </div>
          <button type="submit" className="bouton" disabled={enCours}>{enCours ? "Enregistrement…" : "Garder la dépense"}</button>
        </form>
      )}

      {message && (
        <p role={message.type === "erreur" ? "alert" : "status"} className={`rounded-2xl p-3 font-semibold ${message.type === "erreur" ? "bg-statut-retardFond text-statut-retard" : message.type === "info" ? "bg-statut-bientotFond text-statut-bientot" : "bg-statut-okFond text-statut-ok"}`}>
          {message.texte}
        </p>
      )}

      {attente.length > 0 && (
        <section className="carte space-y-2">
          <h2 className="text-lg font-bold">En attente d&apos;envoi ({attente.length})</h2>
          <ul className="divide-y divide-bordure">
            {attente.map((d) => (
              <li key={d.cle_client} className="flex items-start justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="font-semibold">{d.libelle || CATEGORIES[d.categorie as keyof typeof CATEGORIES]} · {formaterFCFA(Number(d.montant))}</p>
                  <p className="text-sm text-gris">{d.vehicule_nom} · {formaterDate(d.date_depense)}</p>
                  {d.erreur && <p className="text-sm font-semibold text-statut-retard">{d.erreur}</p>}
                </div>
                {d.erreur && (
                  <button
                    type="button"
                    className="text-sm font-semibold text-statut-retard"
                    onClick={async () => {
                      await retirerDeLAttente(d.cle_client);
                      rafraichir();
                    }}
                  >
                    Retirer
                  </button>
                )}
              </li>
            ))}
          </ul>
          {enLigne && <button type="button" className="bouton-secondaire w-full" onClick={envoyer}>Envoyer maintenant</button>}
        </section>
      )}
    </main>
  );
}
