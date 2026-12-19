"use client";

import { useActionState } from "react";

type Etat = { erreur?: string; message?: string };

// Petit formulaire à un bouton (archiver, supprimer…), avec confirmation intégrée à la page
// (pas de fenêtre du navigateur) et message de retour.
export function BoutonAction({
  action,
  libelle,
  enCoursLibelle,
  confirmation,
  danger = false,
}: {
  action: (etat: Etat) => Promise<Etat>;
  libelle: string;
  enCoursLibelle: string;
  confirmation?: string;
  danger?: boolean;
}) {
  const [etat, envoyer, enCours] = useActionState(action, {});
  return (
    <form action={envoyer} className="space-y-2">
      {confirmation && (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" required className="mt-1 h-5 w-5 accent-orange-700" />
          <span>{confirmation}</span>
        </label>
      )}
      <button
        type="submit"
        disabled={enCours}
        className={danger ? "bouton-secondaire w-full border-statut-retard text-statut-retard hover:bg-statut-retardFond" : "bouton-secondaire w-full"}
      >
        {enCours ? enCoursLibelle : libelle}
      </button>
      {etat.erreur && <p role="alert" className="text-sm font-semibold text-statut-retard">{etat.erreur}</p>}
      {etat.message && <p role="status" className="text-sm font-semibold text-statut-ok">{etat.message}</p>}
    </form>
  );
}
