import { Logo } from "@/components/logo";
import { Formulaire } from "@/components/formulaire";
import { changerMotDePasse } from "../(auth)/actions";

export const metadata = { title: "Nouveau mot de passe" };

// Atteinte après le lien « mot de passe oublié » : la session de récupération est active.
export default function PageNouveauMotDePasse() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-8 px-4 py-10">
      <div className="flex justify-center">
        <Logo hauteur={44} />
      </div>
      <div className="carte space-y-5">
        <h1 className="text-2xl font-extrabold">Nouveau mot de passe</h1>
        <Formulaire
          action={changerMotDePasse}
          bouton="Enregistrer"
          boutonEnCours="Enregistrement…"
          champs={[
            { nom: "mot_de_passe", libelle: "Nouveau mot de passe (8 caractères minimum)", type: "password", autoComplete: "new-password" },
            { nom: "confirmation", libelle: "Confirmez le mot de passe", type: "password", autoComplete: "new-password" },
          ]}
        />
      </div>
    </main>
  );
}
