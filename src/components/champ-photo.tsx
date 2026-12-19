"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";

// Champ photo : sur téléphone, propose l'appareil photo ou la galerie. Aperçu avant l'envoi.
export function ChampPhoto({ photoActuelle }: { photoActuelle?: string | null }) {
  const [apercu, setApercu] = useState<string | null>(null);

  useEffect(() => () => {
    if (apercu) URL.revokeObjectURL(apercu);
  }, [apercu]);

  const image = apercu ?? photoActuelle ?? null;

  return (
    <div>
      <span className="etiquette">Photo du véhicule <span className="font-normal text-gris">(facultatif)</span></span>
      <div className="flex items-center gap-4">
        <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-fond">
          {image ? (
            <img src={image} alt="Aperçu de la photo" className="h-full w-full object-cover" />
          ) : (
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#5B5B6E" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 8h3l1.5-2h7L17 8h3v11H4z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
          )}
        </div>
        <label className="bouton-secondaire cursor-pointer">
          {image ? "Changer la photo" : "Ajouter une photo"}
          <input
            type="file"
            name="photo"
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
  );
}
