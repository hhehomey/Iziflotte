"use client";

import { useActionState, useState } from "react";
import type { EtatAction } from "@/app/(app)/echeances/actions";

export function FormulaireRenouvellement({
  action,
  aujourdhui,
  montantPrevu,
  prochaineDate,
  avecKilometrage = false,
}: {
  action: (etat: EtatAction, donnees: FormData) => Promise<EtatAction>;
  aujourdhui: string;
  montantPrevu: number | null;
  prochaineDate: string | null;
  avecKilometrage?: boolean;
}) {
  const [etat, envoyer, enCours] = useActionState(action, {});
  const [sansSuite, setSansSuite] = useState(false);

  return (
    <form action={envoyer} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="date_paiement" className="etiquette">Payée le</label>
          <input id="date_paiement" name="date_paiement" type="date" required max={aujourdhui} defaultValue={aujourdhui} className="champ" />
        </div>
        <div>
          <label htmlFor="montant_paye" className="etiquette">Montant payé (FCFA)</label>
          <input id="montant_paye" name="montant_paye" inputMode="numeric" defaultValue={montantPrevu ?? ""} placeholder="Ex. : 150 000" className="champ" />
          <p className="mt-1 text-sm text-gris">Il sera ajouté aux dépenses du véhicule.</p>
        </div>
      </div>

      {avecKilometrage && (
        <div>
          <label htmlFor="kilometrage" className="etiquette">Kilométrage au compteur</label>
          <input id="kilometrage" name="kilometrage" inputMode="numeric" placeholder="Ex. : 124 600" className="champ" />
          <p className="mt-1 text-sm text-gris">Le prochain rappel sera calculé à partir de ce kilométrage.</p>
        </div>
      )}

      {!sansSuite && (
        <div>
          <label htmlFor="prochaine_date" className="etiquette">Prochaine date limite</label>
          <input id="prochaine_date" name="prochaine_date" type="date" defaultValue={prochaineDate ?? ""} className="champ" />
          <p className="mt-1 text-sm text-gris">
            {prochaineDate ? "Calculée selon la fréquence de renouvellement. Modifiez-la si besoin." : "Laissez vide s'il n'y a pas d'échéance suivante."}
          </p>
        </div>
      )}

      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          name="sans_suite"
          value="oui"
          checked={sansSuite}
          onChange={(e) => setSansSuite(e.target.checked)}
          className="mt-1 h-5 w-5 accent-orange-700"
        />
        <span>Pas d&apos;échéance suivante (véhicule vendu, contrat arrêté…)</span>
      </label>

      {etat.erreur && (
        <p role="alert" className="rounded-2xl bg-statut-retardFond p-3 text-sm font-semibold text-statut-retard">{etat.erreur}</p>
      )}
      <button type="submit" className="bouton" disabled={enCours}>{enCours ? "Enregistrement…" : "Marquer comme payée"}</button>
    </form>
  );
}
