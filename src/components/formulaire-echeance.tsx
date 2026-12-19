"use client";

import { useActionState, useState } from "react";
import type { EtatAction } from "@/app/(app)/echeances/actions";
import { PERIODICITES, type TypeEcheance } from "@/lib/echeances";

type Valeurs = {
  vehicule_id?: string;
  type_code?: string;
  libelle?: string;
  date_limite?: string;
  montant_prevu?: number | null;
  reference?: string | null;
  periodicite_mois?: number | null;
  km_limite?: number | null;
  intervalle_km?: number | null;
};

export function FormulaireEcheance({
  action,
  types,
  vehicules,
  valeurs = {},
  bouton,
}: {
  action: (etat: EtatAction, donnees: FormData) => Promise<EtatAction>;
  types: TypeEcheance[];
  vehicules: { id: string; nom: string; immatriculation: string }[];
  valeurs?: Valeurs;
  bouton: string;
}) {
  const [etat, envoyer, enCours] = useActionState(action, {});
  const [typeCode, setTypeCode] = useState(valeurs.type_code ?? types[0]?.code ?? "");
  const type = types.find((t) => t.code === typeCode);
  const [periodicite, setPeriodicite] = useState<string>(
    valeurs.periodicite_mois !== undefined ? String(valeurs.periodicite_mois ?? "") : String(type?.periodicite_mois ?? ""),
  );

  const [intervalleKm, setIntervalleKm] = useState<string>(
    valeurs.intervalle_km !== undefined ? String(valeurs.intervalle_km ?? "") : String(type?.intervalle_km ?? ""),
  );
  const avecKm = Boolean(intervalleKm) || valeurs.km_limite != null;

  function changerType(code: string) {
    setTypeCode(code);
    const t = types.find((x) => x.code === code);
    setPeriodicite(String(t?.periodicite_mois ?? ""));
    setIntervalleKm(String(t?.intervalle_km ?? ""));
  }

  const optionsPeriodicite = PERIODICITES.some((p) => String(p.mois) === periodicite) || periodicite === ""
    ? PERIODICITES
    : [...PERIODICITES, { mois: Number(periodicite), libelle: `Tous les ${periodicite} mois` }];

  return (
    <form action={envoyer} className="space-y-4" noValidate>
      <div>
        <label htmlFor="vehicule_id" className="etiquette">Véhicule</label>
        <select id="vehicule_id" name="vehicule_id" defaultValue={valeurs.vehicule_id ?? vehicules[0]?.id} className="champ">
          {vehicules.map((v) => (
            <option key={v.id} value={v.id}>{v.nom} · {v.immatriculation}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="type_code" className="etiquette">Type d&apos;échéance</label>
        <select id="type_code" name="type_code" value={typeCode} onChange={(e) => changerType(e.target.value)} className="champ">
          {types.map((t) => (
            <option key={t.code} value={t.code}>{t.libelle}</option>
          ))}
        </select>
        {type?.aide && <p className="mt-1 text-sm text-gris">{type.aide}</p>}
      </div>

      <div>
        <label htmlFor="libelle" className="etiquette">
          Nom affiché {typeCode !== "autre" && <span className="font-normal text-gris">(facultatif)</span>}
        </label>
        <input
          id="libelle"
          name="libelle"
          maxLength={80}
          defaultValue={valeurs.libelle && valeurs.libelle !== type?.libelle ? valeurs.libelle : ""}
          placeholder={typeCode === "autre" ? "Ex. : Carte de transport" : type?.libelle}
          className="champ"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="date_limite" className="etiquette">Date limite</label>
          <input id="date_limite" name="date_limite" type="date" required defaultValue={valeurs.date_limite} className="champ" />
        </div>
        <div>
          <label htmlFor="montant_prevu" className="etiquette">Montant prévu <span className="font-normal text-gris">(FCFA, facultatif)</span></label>
          <input id="montant_prevu" name="montant_prevu" inputMode="numeric" defaultValue={valeurs.montant_prevu ?? ""} placeholder="Ex. : 150 000" className="champ" />
        </div>
      </div>

      <div>
        <label htmlFor="periodicite_mois" className="etiquette">Renouvellement</label>
        <select id="periodicite_mois" name="periodicite_mois" value={periodicite} onChange={(e) => setPeriodicite(e.target.value)} className="champ">
          <option value="">Pas de renouvellement automatique</option>
          {optionsPeriodicite.map((p) => (
            <option key={p.mois} value={p.mois}>{p.libelle}</option>
          ))}
        </select>
        <p className="mt-1 text-sm text-gris">Une fois payée, l&apos;échéance suivante est créée toute seule à cette fréquence.</p>
      </div>

      {avecKm && (
        <div className="grid gap-4 rounded-2xl bg-fond p-4 sm:grid-cols-2">
          <div>
            <label htmlFor="km_limite" className="etiquette">Ou au kilométrage</label>
            <input id="km_limite" name="km_limite" inputMode="numeric" defaultValue={valeurs.km_limite ?? ""} placeholder="Ex. : 130 000" className="champ" />
            <p className="mt-1 text-sm text-gris">Compteur à ne pas dépasser. Le premier des deux (date ou kilomètres) déclenche le rappel.</p>
          </div>
          <div>
            <label htmlFor="intervalle_km" className="etiquette">Puis tous les (km)</label>
            <input id="intervalle_km" name="intervalle_km" inputMode="numeric" value={intervalleKm} onChange={(e) => setIntervalleKm(e.target.value)} placeholder="Ex. : 5 000" className="champ" />
          </div>
        </div>
      )}

      <div>
        <label htmlFor="reference" className="etiquette">Référence <span className="font-normal text-gris">(n° de police, de quittance… facultatif)</span></label>
        <input id="reference" name="reference" maxLength={60} defaultValue={valeurs.reference ?? ""} className="champ" />
      </div>

      {etat.erreur && (
        <p role="alert" className="rounded-2xl bg-statut-retardFond p-3 text-sm font-semibold text-statut-retard">{etat.erreur}</p>
      )}
      <button type="submit" className="bouton" disabled={enCours}>{enCours ? "Enregistrement…" : bouton}</button>
    </form>
  );
}
