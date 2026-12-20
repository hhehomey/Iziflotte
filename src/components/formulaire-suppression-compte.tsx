"use client";

import { useActionState } from "react";
import type { EtatReglages } from "@/app/(app)/reglages/actions";

export function FormulaireSuppressionCompte({ action }: { action: (etat: EtatReglages, donnees: FormData) => Promise<EtatReglages> }) {
  const [etat, envoyer, enCours] = useActionState(action, {});
  return (
    <form action={envoyer} className="space-y-3">
      <p className="text-sm">
        Tout sera effacé définitivement : véhicules, échéances, dépenses, documents et photos. Pensez à télécharger vos dépenses (page Dépenses, bouton CSV) avant.
      </p>
      <div>
        <label htmlFor="mot_de_passe_suppr" className="etiquette">
          Votre mot de passe
        </label>
        <input id="mot_de_passe_suppr" name="mot_de_passe" type="password" autoComplete="current-password" required className="champ" />
      </div>
      <div>
        <label htmlFor="confirmation" className="etiquette">
          Tapez SUPPRIMER pour confirmer
        </label>
        <input id="confirmation" name="confirmation" required autoComplete="off" autoCapitalize="characters" className="champ" />
      </div>
      {etat.erreur && (
        <p role="alert" className="rounded-2xl bg-statut-retardFond p-3 text-sm font-semibold text-statut-retard">
          {etat.erreur}
        </p>
      )}
      <button type="submit" disabled={enCours} className="bouton bg-statut-retard hover:bg-statut-retard">
        {enCours ? "Suppression…" : "Supprimer mon compte"}
      </button>
    </form>
  );
}
