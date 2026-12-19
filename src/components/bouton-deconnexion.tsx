"use client";

import { oublierVehicules } from "@/lib/file-hors-ligne";

// Déconnexion : on efface aussi la liste des véhicules gardée dans le téléphone (saisie hors ligne).
export function BoutonDeconnexion({ action, className, libelle }: { action: () => Promise<void>; className: string; libelle: string }) {
  return (
    <form action={action} onSubmit={() => oublierVehicules()}>
      <button type="submit" className={className}>{libelle}</button>
    </form>
  );
}
