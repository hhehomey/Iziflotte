import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Pages accessibles sans être connecté.
const PAGES_PUBLIQUES = ["/connexion", "/inscription", "/mot-de-passe-oublie", "/auth/"];

export async function middleware(requete: NextRequest) {
  let reponse = NextResponse.next({ request: requete });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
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
  const {
    data: { user },
  } = await supabase.auth.getUser();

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
  // Tout sauf les fichiers statiques, les icônes et le manifeste.
  matcher: [
    "/((?!_next/static|_next/image|icons/|icon\\.svg|apple-icon\\.png|manifest\\.webmanifest|opengraph-image|logo|.*\\.(?:png|svg|jpg|jpeg|webp|ico)$).*)",
  ],
};
