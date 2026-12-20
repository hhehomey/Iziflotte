"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { enregistrerDocument } from "@/app/(app)/documents/actions";
import { compresserPhoto } from "@/lib/compression-image";
import { CATEGORIES_DOCUMENT, cheminDocument, formaterTaille, libelleCategorie, typeFichier, verifierFichier } from "@/lib/documents";

type Vehicule = { id: string; nom: string; immatriculation: string };

// Identifiant aléatoire, y compris sur les navigateurs sans crypto.randomUUID.
function nouvelId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const o = crypto.getRandomValues(new Uint8Array(16));
  o[6] = (o[6] & 0x0f) | 0x40;
  o[8] = (o[8] & 0x3f) | 0x80;
  const h = [...o].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const MESSAGES: Record<string, string> = {
  session_expiree: "Votre session a expiré. Reconnectez-vous, puis choisissez à nouveau le fichier : l'envoi reprendra où il s'était arrêté.",
  trop_lourd: "Ce fichier dépasse 50 Mo.",
  refuse: "L'envoi a été refusé. Reconnectez-vous et réessayez.",
  reseau: "L'envoi n'a pas pu se terminer. Choisissez à nouveau le même fichier : il reprendra où il s'était arrêté.",
};

export function FormulaireDocument({
  utilisateur,
  vehicules,
  vehiculeInitial,
  categorieInitiale,
  echeance,
}: {
  utilisateur: string;
  vehicules: Vehicule[];
  vehiculeInitial?: string;
  categorieInitiale?: string;
  echeance?: { id: string; libelle: string };
}) {
  const router = useRouter();
  const [vehicule, setVehicule] = useState(vehiculeInitial ?? (vehicules.length === 1 ? vehicules[0].id : ""));
  const [categorie, setCategorie] = useState(categorieInitiale ?? "carte_grise");
  const [titre, setTitre] = useState(libelleCategorie(categorieInitiale ?? "carte_grise"));
  const [titreModifie, setTitreModifie] = useState(false);
  const [fichier, setFichier] = useState<File | null>(null);
  const [etape, setEtape] = useState<"saisie" | "preparation" | "envoi" | "enregistrement">("saisie");
  const [pourcentage, setPourcentage] = useState(0);
  const [attenteReseau, setAttenteReseau] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const annulation = useRef<AbortController | null>(null);

  useEffect(() => () => annulation.current?.abort(), []);
  const occupe = etape !== "saisie";

  function choisirCategorie(code: string) {
    setCategorie(code);
    if (!titreModifie) setTitre(libelleCategorie(code));
  }

  function choisirFichier(f: File | null) {
    setErreur(null);
    if (f) {
      const probleme = verifierFichier(f);
      if (probleme) {
        setErreur(probleme);
        setFichier(null);
        return;
      }
    }
    setFichier(f);
  }

  async function envoyer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErreur(null);
    if (!vehicule) return setErreur("Choisissez un véhicule.");
    if (!titre.trim()) return setErreur("Donnez un titre au document.");
    if (!fichier) return setErreur("Choisissez un fichier : PDF ou photo.");
    const dateDocument = String(new FormData(e.currentTarget).get("date_document") ?? "");

    try {
      setEtape("preparation");
      let aEnvoyer: File = fichier;
      let type = typeFichier(fichier)!;
      // Photo lourde : réduite dans le téléphone (texte toujours lisible), sauf HEIC que la plupart des navigateurs ne savent pas lire.
      if ((type === "image/jpeg" || type === "image/png" || type === "image/webp") && fichier.size > 800 * 1024) {
        try {
          aEnvoyer = await compresserPhoto(fichier, 2000, 0.85);
          type = "image/jpeg";
        } catch {
          aEnvoyer = fichier;
        }
      }
      const chemin = cheminDocument(utilisateur, vehicule, nouvelId(), type);
      if (!chemin) throw new Error("reseau");

      setEtape("envoi");
      annulation.current = new AbortController();
      // Chargé seulement au moment de l'envoi : page plus légère sur les petits téléphones.
      const { televerserDocument } = await import("@/lib/televersement-document");
      const cheminFinal = await televerserDocument(
        aEnvoyer,
        chemin,
        type,
        (s) => {
          setAttenteReseau(s.enAttenteReseau);
          if (s.pourcentage >= 0) setPourcentage(s.pourcentage);
        },
        annulation.current.signal,
      );

      setEtape("enregistrement");
      const r = await enregistrerDocument({ vehicule_id: vehicule, categorie, titre, date_document: dateDocument, chemin: cheminFinal, echeance_id: echeance?.id });
      if (r.erreur) throw new Error(r.erreur);
      router.push(echeance ? `/echeances/${echeance.id}?document=1` : `/documents?vehicule=${vehicule}&ajoute=1`);
      router.refresh();
    } catch (err) {
      const code = err instanceof Error ? err.message : "reseau";
      if (code !== "annule") setErreur(MESSAGES[code] ?? code);
      setEtape("saisie");
      setAttenteReseau(false);
    }
  }

  return (
    <form onSubmit={envoyer} className="space-y-4" noValidate>
      {echeance && (
        <p className="rounded-2xl bg-fond p-3 text-sm">
          Ce document sera joint à l&apos;échéance <strong>{echeance.libelle}</strong>.
        </p>
      )}
      <div>
        <label htmlFor="vehicule" className="etiquette">
          Véhicule
        </label>
        <select id="vehicule" className="champ" value={vehicule} onChange={(e) => setVehicule(e.target.value)} disabled={occupe || Boolean(echeance)}>
          <option value="">Choisir…</option>
          {vehicules.map((v) => (
            <option key={v.id} value={v.id}>
              {v.nom} · {v.immatriculation}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="categorie" className="etiquette">
          Catégorie
        </label>
        <select id="categorie" className="champ" value={categorie} onChange={(e) => choisirCategorie(e.target.value)} disabled={occupe}>
          {CATEGORIES_DOCUMENT.map((c) => (
            <option key={c.code} value={c.code}>
              {c.libelle}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="titre" className="etiquette">
          Titre
        </label>
        <input
          id="titre"
          className="champ"
          maxLength={120}
          value={titre}
          onChange={(e) => {
            setTitre(e.target.value);
            setTitreModifie(true);
          }}
          disabled={occupe}
          placeholder="Ex. : Attestation d'assurance 2027"
        />
      </div>

      <div>
        <label htmlFor="date_document" className="etiquette">
          Date du document <span className="font-normal text-gris">(facultatif)</span>
        </label>
        <input id="date_document" name="date_document" type="date" className="champ" disabled={occupe} />
      </div>

      <div>
        <label htmlFor="fichier" className="etiquette">
          Fichier : PDF ou photo, 50 Mo maximum
        </label>
        <input
          id="fichier"
          type="file"
          accept="application/pdf,image/*"
          className="block w-full rounded-2xl border border-dashed border-bordure bg-white p-4 text-base file:mr-3 file:rounded-xl file:border-0 file:bg-orange-50 file:px-4 file:py-2 file:font-semibold file:text-orange-700"
          onChange={(e) => choisirFichier(e.target.files?.[0] ?? null)}
          disabled={occupe}
        />
        {fichier && (
          <p className="mt-1 text-sm text-gris">
            {fichier.name} · {formaterTaille(fichier.size)}
          </p>
        )}
      </div>

      {etape !== "saisie" && (
        <div role="status" className="space-y-2 rounded-2xl bg-fond p-4">
          <p className="font-semibold">
            {etape === "preparation" && "Préparation du fichier…"}
            {etape === "envoi" && (attenteReseau ? "Connexion perdue : l'envoi reprendra tout seul dès le retour du réseau." : `Envoi en cours : ${pourcentage} %`)}
            {etape === "enregistrement" && "Enregistrement…"}
          </p>
          <div className="h-3 overflow-hidden rounded-full bg-white" aria-hidden="true">
            <div className="h-full rounded-full bg-orange-600 transition-all" style={{ width: `${etape === "enregistrement" ? 100 : pourcentage}%` }} />
          </div>
          {etape === "envoi" && (
            <button type="button" className="lien text-sm" onClick={() => annulation.current?.abort()}>
              Annuler l&apos;envoi
            </button>
          )}
        </div>
      )}

      {erreur && (
        <p role="alert" className="rounded-2xl bg-statut-retardFond p-3 text-sm font-semibold text-statut-retard">
          {erreur}
        </p>
      )}

      <button type="submit" className="bouton" disabled={occupe}>
        {occupe ? "Envoi en cours…" : "Ajouter le document"}
      </button>
    </form>
  );
}
