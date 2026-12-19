// Adresse publique de l'application, utilisée dans les liens des e-mails.
// Ordre : NEXT_PUBLIC_SITE_URL, puis le domaine de production fourni par Vercel, puis localhost en développement.
// Jamais l'en-tête Host de la requête (il peut être falsifié).
export function adresseSite(): string {
  const explicite = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicite) return explicite.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel.replace(/\/+$/, "")}`;
  return "http://localhost:3000";
}
