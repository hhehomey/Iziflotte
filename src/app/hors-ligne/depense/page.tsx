import { SaisieHorsLigne } from "@/components/saisie-hors-ligne";

export const metadata = { title: "Dépense sans réseau" };

// Page statique, gardée par le service worker : elle s'ouvre même sans connexion.
// Elle ne contient aucune donnée côté serveur : tout vient du téléphone (véhicules mémorisés, file d'attente).
export const dynamic = "force-static";

export default function PageHorsLigne() {
  return <SaisieHorsLigne />;
}
