"use client";

import { useEffect } from "react";

// Enregistre le service worker (saisie des dépenses sans réseau). Sa version suit le déploiement.
export function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    const version = process.env.NEXT_PUBLIC_VERSION ?? "dev";
    navigator.serviceWorker.register(`/sw.js?v=${encodeURIComponent(version)}`).catch(() => {});
  }, []);
  return null;
}
