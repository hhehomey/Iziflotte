"use client";

import { useActionState, useState } from "react";
import type { EtatReglages } from "@/app/(app)/reglages/actions";
import { DELAIS_PROPOSES, libelleDelai } from "@/lib/reglages";

export function FormulaireReglages({
  action,
  alertesEmail,
  delais,
  rapportMensuel,
}: {
  action: (etat: EtatReglages, donnees: FormData) => Promise<EtatReglages>;
  alertesEmail: boolean;
  delais: number[];
  rapportMensuel: boolean;
}) {
  const [etat, envoyer, enCours] = useActionState(action, {});
  const [actives, setActives] = useState(alertesEmail);

  return (
    <form action={envoyer} className="space-y-5">
      <fieldset className="space-y-2">
        <legend className="etiquette">E-mails d’alerte</legend>
        {[
          { v: "oui", t: "Oui, prévenez-moi par e-mail" },
          { v: "non", t: "Non, je ne veux pas d'e-mails" },
        ].map((o) => (
          <label key={o.v} className="flex min-h-[48px] items-center gap-3 rounded-2xl border border-bordure bg-white px-4">
            <input type="radio" name="alertes_email" value={o.v} defaultChecked={(o.v === "oui") === alertesEmail} onChange={() => setActives(o.v === "oui")} className="h-5 w-5 accent-orange-700" />
            <span className="font-semibold">{o.t}</span>
          </label>
        ))}
      </fieldset>

      <fieldset className="space-y-2" disabled={!actives}>
        <legend className="etiquette">Me prévenir</legend>
        <div className={`grid grid-cols-2 gap-2 sm:grid-cols-4 ${actives ? "" : "opacity-50"}`}>
          {DELAIS_PROPOSES.map((d) => (
            <label key={d} className="flex min-h-[48px] items-center gap-3 rounded-2xl border border-bordure bg-white px-4">
              <input type="checkbox" name="delais" value={d} defaultChecked={delais.includes(d)} className="h-5 w-5 accent-orange-700" />
              <span>{libelleDelai(d)}</span>
            </label>
          ))}
        </div>
        <p className="text-sm text-gris">En cas de retard, vous recevez aussi un e-mail le lendemain de la date limite. Pour la vidange, un e-mail part aussi à moins de 500 km de la limite.</p>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="etiquette">Rapport mensuel</legend>
        <p className="text-sm text-gris">Le 1er de chaque mois : ce qu’a coûté chaque véhicule le mois passé, les retards et ce qu’il faudra payer dans le mois.</p>
        {[
          { v: "oui", t: "Oui, envoyez-moi le rapport" },
          { v: "non", t: "Non merci" },
        ].map((o) => (
          <label key={o.v} className="flex min-h-[48px] items-center gap-3 rounded-2xl border border-bordure bg-white px-4">
            <input type="radio" name="rapport_mensuel" value={o.v} defaultChecked={(o.v === "oui") === rapportMensuel} className="h-5 w-5 accent-orange-700" />
            <span className="font-semibold">{o.t}</span>
          </label>
        ))}
      </fieldset>

      {etat.erreur && (
        <p role="alert" className="rounded-2xl bg-statut-retardFond p-3 text-sm font-semibold text-statut-retard">
          {etat.erreur}
        </p>
      )}
      {etat.message && (
        <p role="status" className="rounded-2xl bg-statut-okFond p-3 text-sm font-semibold text-statut-ok">
          {etat.message}
        </p>
      )}
      <button type="submit" className="bouton" disabled={enCours}>
        {enCours ? "Enregistrement…" : "Enregistrer"}
      </button>
    </form>
  );
}
