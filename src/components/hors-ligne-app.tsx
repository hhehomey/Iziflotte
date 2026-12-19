"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { envoyerEnAttente, listerEnAttente, memoriserVehicules, type VehiculeMemorise } from "@/lib/file-hors-ligne";

// Dans l'application connectée : garde les véhicules pour la saisie sans réseau,
// envoie les dépenses en attente au retour du réseau, et affiche un bandeau s'il en reste.
export function HorsLigneApp({ utilisateur, vehicules }: { utilisateur: string; vehicules: VehiculeMemorise[] }) {
  const [enAttente, setEnAttente] = useState(0);

  useEffect(() => {
    memoriserVehicules(utilisateur, vehicules);
  }, [utilisateur, vehicules]);

  useEffect(() => {
    let actif = true;
    async function synchroniser() {
      try {
        if (navigator.onLine) await envoyerEnAttente(utilisateur);
        const reste = (await listerEnAttente()).filter((d) => d.utilisateur === utilisateur).length;
        if (actif) setEnAttente(reste);
      } catch {
        // IndexedDB indisponible : rien à synchroniser
      }
    }
    synchroniser();
    window.addEventListener("online", synchroniser);
    return () => {
      actif = false;
      window.removeEventListener("online", synchroniser);
    };
  }, [utilisateur]);

  if (!enAttente) return null;
  return (
    <p role="status" className="mb-4 rounded-2xl bg-statut-bientotFond p-3 text-sm font-semibold text-statut-bientot">
      {enAttente} dépense{enAttente > 1 ? "s" : ""} notée{enAttente > 1 ? "s" : ""} sans réseau en attente d&apos;envoi.{" "}
      <Link href="/hors-ligne/depense" className="underline">Voir</Link>
    </p>
  );
}
