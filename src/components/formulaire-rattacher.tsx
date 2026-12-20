"use client";

import { useActionState } from "react";

type Etat = { erreur?: string; message?: string };

// Rattacher à l'échéance un document déjà rangé dans le coffre du véhicule.
export function FormulaireRattacher({ action, documents }: { action: (etat: Etat, donnees: FormData) => Promise<Etat>; documents: { id: string; titre: string }[] }) {
  const [etat, envoyer, enCours] = useActionState(action, {});
  return (
    <form action={envoyer} className="space-y-2">
      <label htmlFor="document_id" className="etiquette">
        Ou choisir un document déjà enregistré
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <select id="document_id" name="document_id" className="champ" required defaultValue="">
          <option value="" disabled>
            Choisir…
          </option>
          {documents.map((d) => (
            <option key={d.id} value={d.id}>
              {d.titre}
            </option>
          ))}
        </select>
        <button type="submit" className="bouton-secondaire shrink-0 sm:w-auto" disabled={enCours}>
          {enCours ? "…" : "Joindre"}
        </button>
      </div>
      {etat.erreur && (
        <p role="alert" className="text-sm font-semibold text-statut-retard">
          {etat.erreur}
        </p>
      )}
    </form>
  );
}
