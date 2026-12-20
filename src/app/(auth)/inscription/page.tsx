import Link from "next/link";
import { Formulaire } from "@/components/formulaire";
import { sInscrire } from "../actions";

export const metadata = { title: "Créer un compte" };

export default function PageInscription() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">Créer un compte</h1>
        <p className="mt-1 text-gris">Gratuit pendant le pilote, quel que soit le nombre de véhicules. Aucune carte bancaire demandée.</p>
      </div>
      <Formulaire
        action={sInscrire}
        bouton="Créer mon compte"
        boutonEnCours="Création…"
        champs={[
          { nom: "email", libelle: "Adresse e-mail", type: "email", autoComplete: "email" },
          { nom: "mot_de_passe", libelle: "Mot de passe (8 caractères minimum)", type: "password", autoComplete: "new-password" },
          { nom: "confirmation", libelle: "Confirmez le mot de passe", type: "password", autoComplete: "new-password" },
        ]}
      />
      <p className="text-sm text-gris">
        En créant un compte, vous acceptez notre{" "}
        <a href="https://www.iziflotte.com/confidentialite" className="lien" target="_blank" rel="noopener">
          politique de confidentialité
        </a>
        . Vos données ne sont ni vendues ni utilisées pour de la publicité.
      </p>
      <p className="text-sm">
        Déjà un compte ?{" "}
        <Link href="/connexion" className="lien">
          Se connecter
        </Link>
      </p>
    </div>
  );
}
