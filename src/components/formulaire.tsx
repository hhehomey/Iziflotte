"use client";

import { useActionState } from "react";
import type { EtatFormulaire } from "@/app/(auth)/actions";

type Champ = {
  nom: string;
  libelle: string;
  type?: "email" | "password" | "text";
  autoComplete?: string;
};

export function Formulaire({
  action,
  champs,
  bouton,
  boutonEnCours,
}: {
  action: (etat: EtatFormulaire, donnees: FormData) => Promise<EtatFormulaire>;
  champs: Champ[];
  bouton: string;
  boutonEnCours: string;
}) {
  const [etat, envoyer, enCours] = useActionState(action, {});

  if (etat.message) {
    return (
      <p role="status" className="rounded-2xl bg-statut-okFond p-4 font-semibold text-statut-ok">
        {etat.message}
      </p>
    );
  }

  return (
    <form action={envoyer} className="space-y-4" noValidate>
      {champs.map((c) => (
        <div key={c.nom}>
          <label htmlFor={c.nom} className="etiquette">
            {c.libelle}
          </label>
          <input
            id={c.nom}
            name={c.nom}
            type={c.type ?? "text"}
            autoComplete={c.autoComplete}
            required
            className="champ"
          />
        </div>
      ))}
      {etat.erreur && (
        <p role="alert" className="rounded-2xl bg-statut-retardFond p-3 text-sm font-semibold text-statut-retard">
          {etat.erreur}
        </p>
      )}
      <button type="submit" className="bouton" disabled={enCours}>
        {enCours ? boutonEnCours : bouton}
      </button>
    </form>
  );
}
