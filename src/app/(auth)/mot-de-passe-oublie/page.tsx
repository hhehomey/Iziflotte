import Link from "next/link";
import { Formulaire } from "@/components/formulaire";
import { demanderNouveauMotDePasse } from "../actions";

export const metadata = { title: "Mot de passe oublié" };

export default function PageMotDePasseOublie() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">Mot de passe oublié</h1>
        <p className="mt-1 text-gris">Nous vous envoyons un lien pour en choisir un nouveau.</p>
      </div>
      <Formulaire
        action={demanderNouveauMotDePasse}
        bouton="Recevoir le lien"
        boutonEnCours="Envoi…"
        champs={[{ nom: "email", libelle: "Adresse e-mail", type: "email", autoComplete: "email" }]}
      />
      <Link href="/connexion" className="lien text-sm">
        Retour à la connexion
      </Link>
    </div>
  );
}
