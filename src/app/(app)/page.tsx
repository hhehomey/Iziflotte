import { formaterFCFA } from "@/lib/argent";

export const metadata = { title: "Accueil" };

export default function Accueil() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold">Bonjour</h1>
        <p className="mt-1 text-gris">Votre flotte en un coup d&apos;œil.</p>
      </div>

      <section className="grid gap-4 sm:grid-cols-3" aria-label="Résumé">
        <div className="carte">
          <p className="text-sm font-semibold text-gris">En retard</p>
          <p className="mt-1 text-4xl font-extrabold text-statut-retard">0</p>
        </div>
        <div className="carte">
          <p className="text-sm font-semibold text-gris">À venir (30 jours)</p>
          <p className="mt-1 text-4xl font-extrabold text-statut-bientot">0</p>
        </div>
        <div className="carte">
          <p className="text-sm font-semibold text-gris">À prévoir (30 jours)</p>
          <p className="mt-1 text-3xl font-extrabold">{formaterFCFA(0)}</p>
        </div>
      </section>

      <section className="carte">
        <h2 className="text-xl font-bold">Commencez par ajouter votre premier véhicule</h2>
        <p className="mt-1 text-gris">
          Ensuite, notez ses échéances (assurance, visite technique, taxes, vidange) : IziFlotte vous prévient avant
          chaque date limite.
        </p>
        <p className="mt-3 text-sm text-gris">Disponible à la prochaine étape.</p>
      </section>
    </div>
  );
}
