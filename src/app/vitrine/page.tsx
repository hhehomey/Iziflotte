import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";

// Page vitrine servie sur iziflotte.com (le middleware y dirige le domaine racine).
const APP = "https://app.iziflotte.com";
const CONTACT = "contact@iziflotte.com";

export const metadata: Metadata = {
  title: { absolute: "IziFlotte · Votre flotte, toujours en règle" },
  description:
    "Assurance, TVM, visite technique, vidange : IziFlotte prévient les gérants de flotte avant chaque date limite et suit le coût de chaque véhicule. Gratuit pendant le pilote.",
  alternates: { canonical: "https://www.iziflotte.com/" },
  openGraph: {
    title: "IziFlotte · Votre flotte, toujours en règle",
    description: "Ne ratez plus une assurance, une TVM ou une visite technique. Gratuit pendant le pilote.",
    url: "https://www.iziflotte.com/",
    siteName: "IziFlotte",
    locale: "fr_FR",
    type: "website",
  },
};

export const dynamic = "force-static";

function Icone({ d }: { d: React.ReactNode }) {
  return (
    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-orange-700">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {d}
      </svg>
    </span>
  );
}

const FONCTIONS = [
  {
    titre: "Toutes les échéances au même endroit",
    texte: "Assurance, TVM, visite technique, vidange : chaque date limite de chaque véhicule, avec son état écrit en clair : à jour, à venir ou en retard.",
    icone: <><rect x="4" y="5" width="16" height="15" rx="2.5" /><path d="M4 10h16M8.5 3v4M15.5 3v4m-6.5 7.5 2 2 3.5-3.5" /></>,
  },
  {
    titre: "Prévenu avant, pas après",
    texte: "Un e-mail 30, 15 et 7 jours avant chaque échéance, puis le jour même. Vous avez le temps de payer sans courir.",
    icone: <><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" /><path d="M10 20a2 2 0 0 0 4 0" /></>,
  },
  {
    titre: "Vidange au kilomètre",
    texte: "Tous les 5 000 km ou tous les 3 mois, au premier des deux atteint. Entre deux relevés, IziFlotte estime le compteur.",
    icone: <><path d="M4.5 16a7.5 7.5 0 1 1 15 0" /><path d="m12 16 4-4" /><circle cx="12" cy="16" r="1.2" /></>,
  },
  {
    titre: "Ce que coûte chaque véhicule",
    texte: "Carburant, réparations, assurance, taxes : le coût total et le coût au kilomètre de chaque véhicule, en FCFA.",
    icone: <><rect x="3.5" y="6" width="17" height="12" rx="2.5" /><path d="M3.5 10h17M7 14.5h4" /></>,
  },
  {
    titre: "L'argent à prévoir",
    texte: "Combien sortir dans les 30, 60 et 90 prochains jours pour garder toute la flotte en règle. Plus de mauvaise surprise en fin de mois.",
    icone: <><path d="M4 19V5m0 14h16" /><path d="m7 15 3.5-4 3 2.5L19 7" /></>,
  },
  {
    titre: "Les reçus en photo",
    texte: "Photographiez le reçu au moment de payer : il reste rangé avec la dépense, à l'abri, consultable depuis le téléphone.",
    icone: <><path d="M4 8h3l1.5-2h7L17 8h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  },
];

const ETAPES = [
  { titre: "Créez votre compte", texte: "Une adresse e-mail et un mot de passe. Aucune carte bancaire." },
  { titre: "Ajoutez vos véhicules", texte: "Nom, immatriculation, photo si vous voulez, puis les dates d'assurance, de TVM et de visite technique." },
  { titre: "Laissez IziFlotte veiller", texte: "Vous recevez les rappels à temps. Quand c'est payé, un geste suffit : la prochaine échéance se crée toute seule." },
];

const QUESTIONS = [
  {
    q: "Combien ça coûte ?",
    r: "Rien pendant le pilote, quel que soit le nombre de véhicules. Ensuite, un abonnement mensuel par véhicule en FCFA, payable par mobile money, avec un accès gratuit pour un véhicule. Vous serez prévenu bien avant toute fin de gratuité.",
  },
  {
    q: "Faut-il installer une application ?",
    r: "Non. IziFlotte s'ouvre dans le navigateur du téléphone ou de l'ordinateur. Vous pouvez l'ajouter à l'écran d'accueil comme une application.",
  },
  {
    q: "Et quand il n'y a pas de réseau ?",
    r: "Vous pouvez quand même noter une dépense : elle est gardée dans le téléphone et envoyée toute seule au retour du réseau, sans doublon.",
  },
  {
    q: "Mes informations sont-elles protégées ?",
    r: "Oui. Chaque compte ne voit que ses propres véhicules, échéances et dépenses. Les photos et reçus sont stockés en privé et ne s'ouvrent que pour vous.",
  },
  {
    q: "C'est adapté à mon pays ?",
    r: "IziFlotte démarre au Bénin, avec ses échéances par défaut (assurance, TVM, visite technique, vidange). Chaque date et chaque fréquence restent modifiables.",
  },
];

function BoutonEssai({ grand = false }: { grand?: boolean }) {
  return (
    <a
      href={`${APP}/inscription`}
      className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-2xl bg-orange-700 font-bold text-white shadow-carte transition hover:bg-orange-800 ${grand ? "min-h-[56px] px-7 text-lg" : "min-h-[44px] px-5"}`}
    >
      Essayer gratuitement
    </a>
  );
}

// Aperçu illustratif de l'écran d'accueil (exemple, pas de données réelles).
function ApercuTelephone() {
  const lignes = [
    { nom: "Assurance", vehicule: "Hilux livraison", delai: "Dans 12 jours", statut: "À venir", style: "bg-statut-bientotFond text-statut-bientot" },
    { nom: "Visite technique", vehicule: "Corolla direction", delai: "En retard de 3 jours", statut: "En retard", style: "bg-statut-retardFond text-statut-retard" },
    { nom: "Vidange", vehicule: "Hiace navette", delai: "Encore environ 420 km", statut: "À venir", style: "bg-statut-bientotFond text-statut-bientot" },
  ];
  return (
    <figure className="mx-auto w-full max-w-[340px]" aria-label="Exemple d'écran d'accueil IziFlotte">
      <div className="rounded-[2.5rem] border-[10px] border-encre bg-fond p-4 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <Logo hauteur={22} />
          <span className="text-[11px] font-semibold text-gris">Exemple</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-white p-3 shadow-carte">
            <p className="text-[11px] font-semibold text-gris">En retard</p>
            <p className="text-3xl font-extrabold text-statut-retard">1</p>
          </div>
          <div className="rounded-2xl bg-white p-3 shadow-carte">
            <p className="text-[11px] font-semibold text-gris">À venir (30 j)</p>
            <p className="text-3xl font-extrabold text-statut-bientot">2</p>
          </div>
        </div>
        <div className="mt-2 rounded-2xl bg-white p-3 shadow-carte">
          <p className="text-[11px] font-semibold text-gris">Argent à prévoir d&apos;ici 30 jours</p>
          <p className="text-xl font-extrabold">185&#8239;000&nbsp;FCFA</p>
        </div>
        <ul className="mt-2 divide-y divide-bordure rounded-2xl bg-white px-3 shadow-carte">
          {lignes.map((l) => (
            <li key={l.nom} className="flex items-start justify-between gap-2 py-2.5">
              <div className="min-w-0">
                <p className="text-sm font-bold">{l.nom}</p>
                <p className="truncate text-[11px] text-gris">{l.vehicule} · {l.delai}</p>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${l.style}`}>{l.statut}</span>
            </li>
          ))}
        </ul>
      </div>
      <figcaption className="mt-3 text-center text-sm text-gris">Exemple d&apos;écran, véhicules fictifs.</figcaption>
    </figure>
  );
}

export default function Vitrine() {
  return (
    <div className="bg-fond text-encre">
      <header className="sticky top-0 z-20 border-b border-bordure/70 bg-fond/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" aria-label="IziFlotte, accueil"><Logo hauteur={32} /></Link>
          <nav className="flex items-center gap-4">
            <a href={`${APP}/connexion`} className="hidden font-semibold text-encre hover:text-orange-700 sm:inline">Se connecter</a>
            <BoutonEssai />
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-12 md:grid-cols-[1.1fr_0.9fr] md:pt-20">
          <div>
            <p className="mb-4 inline-block rounded-full bg-white px-4 py-1.5 text-sm font-bold text-orange-700 shadow-carte">
              Pour les PME qui gèrent des véhicules au Bénin
            </p>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl md:text-6xl">
              Votre flotte, <span className="text-orange-700">toujours en règle.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-gris sm:text-xl">
              Assurance, TVM, visite technique, vidange : IziFlotte vous prévient avant chaque date limite. Fini les amendes et les véhicules immobilisés pour un papier oublié.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <BoutonEssai grand />
              <p className="text-sm font-semibold text-gris">Gratuit pendant le pilote · sans carte bancaire · sans installation</p>
            </div>
          </div>
          <ApercuTelephone />
        </section>

        <section className="bg-white py-16">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="max-w-3xl text-3xl font-extrabold tracking-tight sm:text-4xl">Un papier oublié coûte toujours plus cher que le papier lui-même.</h2>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {[
                { t: "L'amende au contrôle", d: "Une assurance ou une visite technique expirée de quelques jours suffit." },
                { t: "Le véhicule immobilisé", d: "Une journée sans le camion de livraison, ce sont des clients servis en retard." },
                { t: "Le gérant qui court", d: "Tout repose sur la mémoire d'une personne, sur un cahier ou un tableau Excel." },
              ].map((c) => (
                <div key={c.t} className="rounded-carte bg-fond p-6">
                  <h3 className="text-lg font-bold">{c.t}</h3>
                  <p className="mt-2 text-gris">{c.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16" aria-labelledby="fonctions">
          <div className="mx-auto max-w-6xl px-4">
            <h2 id="fonctions" className="text-3xl font-extrabold tracking-tight sm:text-4xl">Ne rien oublier. Tout maîtriser. Tout anticiper.</h2>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FONCTIONS.map((f) => (
                <article key={f.titre} className="carte flex flex-col gap-4">
                  <Icone d={f.icone} />
                  <h3 className="text-lg font-bold">{f.titre}</h3>
                  <p className="text-gris">{f.texte}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-white py-16" aria-labelledby="etapes">
          <div className="mx-auto max-w-6xl px-4">
            <h2 id="etapes" className="text-3xl font-extrabold tracking-tight sm:text-4xl">Prêt en 10 minutes</h2>
            <ol className="mt-10 grid gap-6 md:grid-cols-3">
              {ETAPES.map((e, i) => (
                <li key={e.titre} className="rounded-carte bg-fond p-6">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-700 text-lg font-extrabold text-white">{i + 1}</span>
                  <h3 className="mt-4 text-lg font-bold">{e.titre}</h3>
                  <p className="mt-2 text-gris">{e.texte}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="py-16" aria-labelledby="terrain">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 md:grid-cols-2 md:items-center">
            <div>
              <h2 id="terrain" className="text-3xl font-extrabold tracking-tight sm:text-4xl">Pensé pour le terrain</h2>
              <p className="mt-4 text-lg text-gris">IziFlotte a été conçu pour les téléphones de tous les jours et les connexions qui coupent.</p>
            </div>
            <ul className="grid gap-3">
              {[
                "Fonctionne dans le navigateur, sans rien installer",
                "Dépenses notées même sans réseau, envoyées au retour de la connexion",
                "Photos compressées dans le téléphone : peu de forfait consommé",
                "Montants en FCFA, langage simple, gros chiffres lisibles en plein soleil",
              ].map((t) => (
                <li key={t} className="flex items-start gap-3 rounded-2xl bg-white p-4 font-semibold shadow-carte">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="px-4 pb-16">
          <div className="mx-auto max-w-6xl rounded-[2rem] bg-encre px-6 py-12 text-center text-white sm:px-12">
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Rejoignez le pilote gratuit</h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-white/80">
              Pendant le pilote, IziFlotte est gratuit, sans limite de véhicules. Vos retours décident des prochaines fonctions.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <BoutonEssai grand />
              <a href={`mailto:${CONTACT}`} className="font-semibold text-orange-200 underline-offset-4 hover:underline">
                Une question ? {CONTACT}
              </a>
            </div>
          </div>
        </section>

        <section className="bg-white py-16" aria-labelledby="questions">
          <div className="mx-auto max-w-3xl px-4">
            <h2 id="questions" className="text-3xl font-extrabold tracking-tight sm:text-4xl">Questions fréquentes</h2>
            <div className="mt-8 divide-y divide-bordure">
              {QUESTIONS.map((x) => (
                <details key={x.q} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold">
                    {x.q}
                    <span className="text-2xl text-orange-700 transition group-open:rotate-45" aria-hidden="true">+</span>
                  </summary>
                  <p className="mt-3 text-gris">{x.r}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-encre py-10 text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between">
          <Logo sombre hauteur={30} />
          <div className="flex flex-col gap-2 text-sm text-white/80 sm:items-end">
            <a href={`mailto:${CONTACT}`} className="hover:text-white">{CONTACT}</a>
            <a href={`${APP}/connexion`} className="hover:text-white">Se connecter</a>
            <div className="flex gap-4">
              <Link href="/mentions-legales" className="hover:text-white">Mentions légales</Link>
              <Link href="/confidentialite" className="hover:text-white">Confidentialité</Link>
            </div>
            <p>© 2026 IziFlotte</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
