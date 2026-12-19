"use client";

import { useActionState, useEffect, useRef } from "react";
import type { EtatAction } from "@/app/(app)/vehicules/actions";

export function FormulaireReleve({
  action,
  aujourdhui,
}: {
  action: (etat: EtatAction, donnees: FormData) => Promise<EtatAction>;
  aujourdhui: string;
}) {
  const [etat, envoyer, enCours] = useActionState(action, {});
  const formulaire = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (etat.message) formulaire.current?.reset();
  }, [etat]);

  return (
    <form ref={formulaire} action={envoyer} className="space-y-3" noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="kilometrage" className="etiquette">Kilométrage au compteur</label>
          <input id="kilometrage" name="kilometrage" inputMode="numeric" required placeholder="Ex. : 125 400" className="champ" />
        </div>
        <div>
          <label htmlFor="releve_le" className="etiquette">Date du relevé</label>
          <input id="releve_le" name="releve_le" type="date" required max={aujourdhui} defaultValue={aujourdhui} className="champ" />
        </div>
      </div>
      {etat.erreur && <p role="alert" className="text-sm font-semibold text-statut-retard">{etat.erreur}</p>}
      {etat.message && <p role="status" className="text-sm font-semibold text-statut-ok">{etat.message}</p>}
      <button type="submit" className="bouton sm:w-auto" disabled={enCours}>
        {enCours ? "Enregistrement…" : "Enregistrer le kilométrage"}
      </button>
    </form>
  );
}
