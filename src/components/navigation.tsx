"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONES: Record<string, React.ReactNode> = {
  accueil: <path d="M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5" />,
  vehicules: (
    <>
      <path d="M4 16.5V12l2-5h12l2 5v4.5M4 16.5h16M4 16.5V19m16-2.5V19M4 12h16" />
      <circle cx="7.5" cy="14.3" r=".9" />
      <circle cx="16.5" cy="14.3" r=".9" />
    </>
  ),
  echeances: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2.5" />
      <path d="M4 10h16M8.5 3v4M15.5 3v4m-6.5 7.5 2 2 3.5-3.5" />
    </>
  ),
  depenses: (
    <>
      <rect x="3.5" y="6" width="17" height="12" rx="2.5" />
      <path d="M3.5 10h17M7 14.5h4" />
    </>
  ),
  documents: (
    <>
      <path d="M7 3.5h7l4.5 4.5v12.5H7z" />
      <path d="M14 3.5V8h4.5M9.5 12.5h6m-6 3.5h6" />
    </>
  ),
};

const LIENS = [
  { href: "/", libelle: "Accueil", icone: "accueil" },
  { href: "/vehicules", libelle: "Véhicules", icone: "vehicules" },
  { href: "/echeances", libelle: "Échéances", icone: "echeances" },
  { href: "/depenses", libelle: "Dépenses", icone: "depenses" },
  { href: "/documents", libelle: "Documents", icone: "documents" },
];

function Icone({ nom }: { nom: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONES[nom]}
    </svg>
  );
}

function estActif(chemin: string, href: string) {
  return href === "/" ? chemin === "/" : chemin === href || chemin.startsWith(`${href}/`);
}

export function NavigationBas() {
  const chemin = usePathname();
  return (
    <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 z-20 border-t border-bordure bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5">
        {LIENS.map((l) => {
          const actif = estActif(chemin, l.href);
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={actif ? "page" : undefined}
                className={`flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${actif ? "text-orange-700" : "text-gris"}`}
              >
                <Icone nom={l.icone} />
                {l.libelle}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function NavigationLaterale() {
  const chemin = usePathname();
  return (
    <nav aria-label="Navigation principale">
      <ul className="space-y-1">
        {LIENS.map((l) => {
          const actif = estActif(chemin, l.href);
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={actif ? "page" : undefined}
                className={`flex min-h-[48px] items-center gap-3 rounded-2xl px-4 font-semibold ${actif ? "bg-orange-50 text-orange-700" : "text-encre hover:bg-fond"}`}
              >
                <Icone nom={l.icone} />
                {l.libelle}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
