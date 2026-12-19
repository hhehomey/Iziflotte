/* eslint-disable @next/next/no-img-element */
// Logo officiel : fichiers dans public/ (source : docs/marque/). Ne pas redessiner ici.
export function Logo({ sombre = false, hauteur = 36 }: { sombre?: boolean; hauteur?: number }) {
  return (
    <img
      src={sombre ? "/logo-fond-sombre.svg" : "/logo.svg"}
      alt="IziFlotte"
      height={hauteur}
      style={{ height: hauteur, width: "auto" }}
    />
  );
}

export function Symbole({ taille = 40 }: { taille?: number }) {
  return <img src="/symbole.svg" alt="" aria-hidden="true" width={taille} height={taille} />;
}
