// Écran provisoire des sections pas encore construites (voir PLAN.md).
export function Bientot({ titre, texte, tranche }: { titre: string; texte: string; tranche: string }) {
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-extrabold">{titre}</h1>
      <div className="carte">
        <p className="text-lg">{texte}</p>
        <p className="mt-2 text-sm text-gris">En préparation ({tranche}).</p>
      </div>
    </div>
  );
}
