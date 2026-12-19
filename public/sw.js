// IziFlotte : service worker. Garde la page de saisie hors ligne et les fichiers de l'application,
// pour pouvoir noter une dépense sans réseau. Les pages contenant des données privées ne sont jamais gardées.
const VERSION = new URL(self.location).searchParams.get("v") || "dev";
const CACHE = `iziflotte-${VERSION}`;
const PAGE_HORS_LIGNE = "/hors-ligne/depense";
const FICHIERS_FIXES = [PAGE_HORS_LIGNE, "/logo.svg", "/icons/icon-192.png", "/manifest.webmanifest"];
// Next.js envoie « Vary: RSC, … » : sans ignoreVary, une page gardée ne serait jamais retrouvée.
const OPTIONS = { ignoreVary: true, ignoreSearch: true };

self.addEventListener("install", (evenement) => {
  evenement.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(FICHIERS_FIXES);
      // Fichiers dont la page hors ligne a besoin (scripts et styles de l'application).
      const html = await (await cache.match(PAGE_HORS_LIGNE, OPTIONS)).text();
      const fichiers = [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)].map((m) => m[1]);
      await cache.addAll([...new Set(fichiers)]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (evenement) => {
  evenement.waitUntil(
    (async () => {
      for (const nom of await caches.keys()) if (nom.startsWith("iziflotte-") && nom !== CACHE) await caches.delete(nom);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (evenement) => {
  const requete = evenement.request;
  if (requete.method !== "GET") return;
  const url = new URL(requete.url);
  if (url.origin !== self.location.origin) return;

  // Navigation : toujours le réseau d'abord (données à jour) ; sans réseau, la page de saisie hors ligne.
  if (requete.mode === "navigate") {
    evenement.respondWith(fetch(requete).catch(async () => (await caches.match(PAGE_HORS_LIGNE, OPTIONS)) || Response.error()));
    return;
  }

  // Fichiers de l'application (noms uniques par version) et images fixes : depuis le cache d'abord.
  if (url.pathname.startsWith("/_next/static/") || FICHIERS_FIXES.includes(url.pathname)) {
    evenement.respondWith(
      (async () => {
        const deja = await caches.match(requete, { ignoreVary: true });
        if (deja) return deja;
        const reponse = await fetch(requete);
        if (reponse.ok) (await caches.open(CACHE)).put(requete, reponse.clone());
        return reponse;
      })(),
    );
  }
});
