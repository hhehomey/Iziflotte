import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ServiceWorker } from "@/components/service-worker";

// Police hébergée avec l'application (pas d'appel à Google Fonts : plus rapide sur connexion lente).
const jakarta = localFont({
  src: [
    { path: "../fonts/plus-jakarta-sans-latin-500-normal.woff2", weight: "500" },
    { path: "../fonts/plus-jakarta-sans-latin-600-normal.woff2", weight: "600" },
    { path: "../fonts/plus-jakarta-sans-latin-700-normal.woff2", weight: "700" },
    { path: "../fonts/plus-jakarta-sans-latin-800-normal.woff2", weight: "800" },
  ],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://app.iziflotte.com"),
  title: { default: "IziFlotte", template: "%s · IziFlotte" },
  description: "Votre flotte, toujours en règle : assurance, taxes, visite technique et entretien de vos véhicules, sans oubli.",
  applicationName: "IziFlotte",
  appleWebApp: { capable: true, title: "IziFlotte", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#F2600C",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={jakarta.variable}>
      <body className="min-h-screen font-sans antialiased">
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
