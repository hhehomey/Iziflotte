"use client";

import { useActionState } from "react";
import type { EtatAction } from "@/app/(app)/vehicules/actions";
import { ChampPhoto } from "@/components/champ-photo";
import { compresserPhoto } from "@/lib/compression-image";
import { CARBURANTS, STATUTS } from "@/lib/vehicules";

type Valeurs = {
  nom?: string;
  immatriculation?: string;
  marque?: string | null;
  modele?: string | null;
  annee?: number | null;
  carburant?: string | null;
  statut?: string;
};

export function FormulaireVehicule({
  action,
  valeurs = {},
  avecKilometrage = false,
  photoActuelle,
  bouton,
}: {
  action: (etat: EtatAction, donnees: FormData) => Promise<EtatAction>;
  valeurs?: Valeurs;
  avecKilometrage?: boolean;
  photoActuelle?: string | null;
  bouton: string;
}) {
  // La photo est compressée dans le téléphone avant l'envoi au serveur.
  async function actionAvecPhoto(etatPrecedent: EtatAction, donnees: FormData): Promise<EtatAction> {
    const photo = donnees.get("photo");
    if (photo instanceof File && photo.size > 0) {
      try {
        donnees.set("photo", await compresserPhoto(photo));
      } catch {
        return { erreur: "Cette photo n'a pas pu être lue. Essayez une autre photo (format JPEG ou PNG)." };
      }
    } else {
      donnees.delete("photo");
    }
    return action(etatPrecedent, donnees);
  }
  const [etat, envoyer, enCours] = useActionState(actionAvecPhoto, {});

  return (
    <form action={envoyer} className="space-y-4" noValidate>
      <div>
        <label htmlFor="nom" className="etiquette">Nom du véhicule</label>
        <input id="nom" name="nom" required maxLength={60} defaultValue={valeurs.nom} placeholder="Ex. : Hilux livraison" className="champ" />
      </div>
      <div>
        <label htmlFor="immatriculation" className="etiquette">Immatriculation</label>
        <input
          id="immatriculation"
          name="immatriculation"
          required
          maxLength={16}
          autoCapitalize="characters"
          defaultValue={valeurs.immatriculation}
          placeholder="Ex. : AB 1234 RB"
          className="champ uppercase"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="marque" className="etiquette">Marque <span className="font-normal text-gris">(facultatif)</span></label>
          <input id="marque" name="marque" maxLength={40} defaultValue={valeurs.marque ?? ""} placeholder="Ex. : Toyota" className="champ" />
        </div>
        <div>
          <label htmlFor="modele" className="etiquette">Modèle <span className="font-normal text-gris">(facultatif)</span></label>
          <input id="modele" name="modele" maxLength={40} defaultValue={valeurs.modele ?? ""} placeholder="Ex. : Hilux" className="champ" />
        </div>
        <div>
          <label htmlFor="annee" className="etiquette">Année <span className="font-normal text-gris">(facultatif)</span></label>
          <input id="annee" name="annee" inputMode="numeric" maxLength={4} defaultValue={valeurs.annee ?? ""} placeholder="Ex. : 2019" className="champ" />
        </div>
        <div>
          <label htmlFor="carburant" className="etiquette">Carburant <span className="font-normal text-gris">(facultatif)</span></label>
          <select id="carburant" name="carburant" defaultValue={valeurs.carburant ?? ""} className="champ">
            <option value="">—</option>
            {Object.entries(CARBURANTS).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      </div>
      <ChampPhoto photoActuelle={photoActuelle} />
      <div>
        <label htmlFor="statut" className="etiquette">État</label>
        <select id="statut" name="statut" defaultValue={valeurs.statut ?? "en_service"} className="champ">
          {Object.entries(STATUTS).map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>
      {avecKilometrage && (
        <div>
          <label htmlFor="kilometrage" className="etiquette">Kilométrage au compteur <span className="font-normal text-gris">(facultatif)</span></label>
          <input id="kilometrage" name="kilometrage" inputMode="numeric" placeholder="Ex. : 125 400" className="champ" />
        </div>
      )}
      {etat.erreur && (
        <p role="alert" className="rounded-2xl bg-statut-retardFond p-3 text-sm font-semibold text-statut-retard">{etat.erreur}</p>
      )}
      <button type="submit" className="bouton" disabled={enCours}>{enCours ? "Enregistrement…" : bouton}</button>
    </form>
  );
}
