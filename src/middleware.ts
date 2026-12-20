import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { configSupabase } from "@/lib/supabase/config";

// Pages accessibles sans être connecté.
// /hors-ligne : page sans donnée serveur ; /api : chaque route vérifie elle-même la connexion (réponse 401, pas de redirection).
const PAGES_PUBLIQUES = ["/connexion", "/inscription", "/mot-de-passe-oublie", "/auth/", "/hors-ligne/", "/api/", "/vitrine", "/robots.txt", "/sitemap.xml"];

function pageConfiguration(probleme: string) {
  const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>IziFlotte : configuration incomplète</title><body style="font-family:system-ui,sans-serif;background:#F6F5F3;color:#12123A;padding:24px;max-width:560px;margin:auto"><h1 style="font-size:22px">IziFlotte n'est pas encore configuré</h1><p>${probleme}</p><p>Dans Vercel : Settings &gt; Environment Variables, vérifiez NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY et NEXT_PUBLIC_SITE_URL, puis redéployez.</p></body></html>`;
  return new NextResponse(html, { status: 503, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

// Domaine racine (iziflotte.com) : page vitrine ; tout le reste est servi par app.iziflotte.com.
const DOMAINES_VITRINE = ["iziflotte.com", "www.iziflotte.com"];
const APP = "https://app.iziflotte.com";
const FICHIERS_VITRINE = ["/robots.txt", "/sitemap.xml"];
const PAGES_VITRINE = ["/mentions-legales", "/confidentialite"];

export async function middleware(requete: NextRequest) {
  const hote = (requete.headers.get("host") ?? "").toLowerCase().replace(/:\d+$/, "");
  if (DOMAINES_VITRINE.includes(hote)) {
    const chemin = requete.nextUrl.pathname;
    if (chemin === "/" || PAGES_VITRINE.includes(chemin)) {
      const url = requete.nextUrl.clone();
      url.pathname = chemin === "/" ? "/vitrine" : `/vitrine${chemin}`;
      return NextResponse.rewrite(url);
    }
    // /api/taches/ : la tâche planifiée de Vercel peut appeler le domaine principal du projet.
    if (FICHIERS_VITRINE.includes(chemin) || chemin.startsWith("/_next/") || chemin.startsWith("/api/taches/") || /\.(?:png|svg|jpg|jpeg|webp|ico|woff2|webmanifest)$/.test(chemin)) {
      return NextResponse.next();
    }
    return NextResponse.redirect(new URL(`${chemin}${requete.nextUrl.search}`, APP), 308);
  }

  const config = configSupabase();
  if (!config.ok) return pageConfiguration(config.probleme);

  let reponse = NextResponse.next({ request: requete });

  const supabase = createServerClient(
    config.url,
    config.cle,
    {
      cookies: {
        getAll() {
          return requete.cookies.getAll();
        },
        setAll(aEcrire) {
          aEcrire.forEach(({ name, value }) => requete.cookies.set(name, value));
          reponse = NextResponse.next({ request: requete });
          aEcrire.forEach(({ name, value, options }) => reponse.cookies.set(name, value, options));
        },
      },
    },
  );

  // getUser() vérifie le jeton auprès de Supabase (ne pas se fier à getSession() côté serveur).
  let user = null;
  try {
    ({
      data: { user },
    } = await supabase.auth.getUser());
  } catch {
    // Supabase injoignable : on traite le visiteur comme non connecté plutôt que de planter.
    user = null;
  }

  const chemin = requete.nextUrl.pathname;
  const estPublique = PAGES_PUBLIQUES.some((p) => chemin === p || chemin.startsWith(p));

  if (!user && !estPublique) {
    const url = requete.nextUrl.clone();
    url.pathname = "/connexion";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return reponse;
}

export const config = {
  // Environnement Node.js complet (et non « Edge ») : la bibliothèque Supabase y fonctionne sans restriction.
  runtime: "nodejs",
  // Tout sauf les fichiers statiques, les icônes et le manifeste.
  matcher: [
    "/((?!_next/static|_next/image|icons/|icon\\.svg|apple-icon\\.png|manifest\\.webmanifest|sw\\.js|opengraph-image|logo|.*\\.(?:png|svg|jpg|jpeg|webp|ico)$).*)",
  ],
};
