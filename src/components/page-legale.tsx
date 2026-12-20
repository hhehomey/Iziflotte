import Link from "next/link";
import { Logo } from "@/components/logo";

// Habillage commun des pages légales de la vitrine : lisible sur téléphone, sans fioriture.
export function PageLegale({ titre, miseAJour, children }: { titre: string; miseAJour: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-fond">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-4 py-5">
        <Link href="/" aria-label="IziFlotte, accueil">
          <Logo hauteur={30} />
        </Link>
        <Link href="/" className="text-sm font-semibold text-gris">
          ← Accueil
        </Link>
      </header>
      <main className="mx-auto max-w-3xl px-4 pb-16">
        <article className="carte space-y-5 leading-relaxed [&_h2]:pt-2 [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_a]:font-semibold [&_a]:text-orange-700 [&_a]:underline">
          <div>
            <h1 className="text-3xl font-extrabold">{titre}</h1>
            <p className="text-sm text-gris">Dernière mise à jour : {miseAJour}</p>
          </div>
          {children}
        </article>
      </main>
    </div>
  );
}
