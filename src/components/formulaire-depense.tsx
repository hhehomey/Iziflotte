"use client";

/* eslint-disable @next/next/no-img-element */
import { useActionState, useEffect, useState } from "react";
import type { EtatAction } from "@/app/(app)/depenses/actions";
import { compresserPhoto } from "@/lib/compression-image";
import { CATEGORIES } from "@/lib/depenses";

type Valeurs = {
  vehicule_id?: string;
  categorie?: string;
  libelle?: string;
  montant?: number;
  date_depense?: string;
  kilometrage?: number | null;
};

export function FormulaireDepense({
  action,
  vehicules,
  aujourdhui,
  valeurs = {},
  justificatifActuel,
  bouton,
}: {
  action: (etat: EtatAction, donnees: FormData) => Promise<EtatAction>;
  vehicules: { id: string; nom: string; immatriculation: string }[];
  aujourdhui: string;
  valeurs?: Valeurs;
  justificatifActuel?: string | null;
  bouton: string;
}) {
  // Identifiant créé sur le téléphone : un double envoi (double clic, réseau qui coupe) n'enregistre qu'une dépense.
  const [cleClient, setCleClient] = useState("");
  useEffect(() => setCleClient(crypto.randomUUID()), []);
  const [apercu, setApercu] = useState<string | null>(null);

  async function actionAvecPhoto(etatPrecedent: EtatAction, donnees: FormData): Promise<EtatAction> {
    const photo = donnees.get("justificatif");
    if (photo instanceof File && photo.size > 0) {
      try {
        donnees.set("justificatif", await compresserPhoto(photo));
      } catch {
        return { erreur: "Cette photo n'a pas pu être lue. Essayez une autre photo." };
      }
    } else {
      donnees.delete("justificatif");
    }
    return action(etatPrecedent, donnees);
  }
  const [etat, envoyer, enCours] = useActionState(actionAvecPhoto, {});
  const image = apercu ?? justificatifActuel ?? null;

  return (
    <form action={envoyer} className="space-y-4" noValidate>
      <input type="hidden" name="cle_client" value={cleClient} />
      <div>
        <label htmlFor="vehicule_id" className="etiquette">Véhicule</label>
        <select id="vehicule_id" name="vehicule_id" defaultValue={valeurs.vehicule_id ?? vehicules[0]?.id} className="champ">
          {vehicules.map((v) => (
            <option key={v.id} value={v.id}>{v.nom} · {v.immatriculation}</option>
          ))}
        </select>
      </div>

      <fieldset>
        <legend className="etiquette">Type de dépense</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {Object.entries(CATEGORIES).map(([code, libelle]) => (
            <label key={code} className="flex min-h-[48px] cursor-pointer items-center gap-2 rounded-2xl border border-bordure bg-white px-3 font-semibold has-[:checked]:border-orange-700 has-[:checked]:bg-orange-50">
              <input type="radio" name="categorie" value={code} defaultChecked={(valeurs.categorie ?? "carburant") === code} className="h-4 w-4 accent-orange-700" />
              {libelle}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="montant" className="etiquette">Montant (FCFA)</label>
          <input id="montant" name="montant" inputMode="numeric" required defaultValue={valeurs.montant ?? ""} placeholder="Ex. : 35 000" className="champ text-lg font-bold" />
        </div>
        <div>
          <label htmlFor="date_depense" className="etiquette">Date</label>
          <input id="date_depense" name="date_depense" type="date" required max={aujourdhui} defaultValue={valeurs.date_depense ?? aujourdhui} className="champ" />
        </div>
      </div>

      <div>
        <label htmlFor="libelle" className="etiquette">Détail <span className="font-normal text-gris">(facultatif)</span></label>
        <input id="libelle" name="libelle" maxLength={120} defaultValue={valeurs.libelle ?? ""} placeholder="Ex. : Plein gasoil, 2 pneus avant…" className="champ" />
      </div>

      <div>
        <label htmlFor="kilometrage" className="etiquette">Kilométrage au compteur <span className="font-normal text-gris">(facultatif)</span></label>
        <input id="kilometrage" name="kilometrage" inputMode="numeric" defaultValue={valeurs.kilometrage ?? ""} placeholder="Ex. : 125 400" className="champ" />
        <p className="mt-1 text-sm text-gris">Il sert à calculer le coût au kilomètre et les rappels de vidange.</p>
      </div>

      <div>
        <span className="etiquette">Photo du reçu <span className="font-normal text-gris">(facultatif)</span></span>
        <div className="flex items-center gap-4">
          {image && <img src={image} alt="Aperçu du reçu" className="h-20 w-16 shrink-0 rounded-xl object-cover" />}
          <label className="bouton-secondaire cursor-pointer">
            {image ? "Changer la photo" : "Photographier le reçu"}
            <input
              type="file"
              name="justificatif"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                setApercu(f ? URL.createObjectURL(f) : null);
              }}
            />
          </label>
        </div>
      </div>

      {etat.erreur && (
        <p role="alert" className="rounded-2xl bg-statut-retardFond p-3 text-sm font-semibold text-statut-retard">{etat.erreur}</p>
      )}
      <button type="submit" className="bouton" disabled={enCours || !cleClient}>{enCours ? "Enregistrement…" : bouton}</button>
    </form>
  );
}
