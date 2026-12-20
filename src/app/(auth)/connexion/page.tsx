import Link from "next/link";
import { Formulaire } from "@/components/formulaire";
import { seConnecter } from "../actions";

export const metadata = { title: "Connexion" };

export default async function PageConnexion({
  searchParams,
}: {
  searchParams: Promise<{ lien?: string }>;
}) {
  const { lien } = await searchParams;
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Connexion</h1>
      {lien === "confirme" && (
        <p role="status" className="rounded-2xl bg-statut-okFond p-3 text-sm font-semibold text-statut-ok">
          Adresse e-mail confirmée. Connectez-vous avec votre mot de passe.
        </p>
      )}
      {lien === "compte_supprime" && (
        <p role="status" className="rounded-2xl bg-statut-okFond p-3 text-sm font-semibold text-statut-ok">
          Votre compte et toutes ses données ont été supprimés.
        </p>
      )}
      {lien === "invalide" && (
        <p role="alert" className="rounded-2xl bg-statut-bientotFond p-3 text-sm font-semibold text-statut-bientot">
          Ce lien n&apos;est plus valable. Connectez-vous ou refaites une demande.
        </p>
      )}
      <Formulaire
        action={seConnecter}
        bouton="Se connecter"
        boutonEnCours="Connexion…"
        champs={[
          { nom: "email", libelle: "Adresse e-mail", type: "email", autoComplete: "email" },
          { nom: "mot_de_passe", libelle: "Mot de passe", type: "password", autoComplete: "current-password" },
        ]}
      />
      <div className="flex flex-col gap-2 text-sm">
        <Link href="/mot-de-passe-oublie" className="lien">
          Mot de passe oublié ?
        </Link>
        <p>
          Pas encore de compte ?{" "}
          <Link href="/inscription" className="lien">
            Créer un compte
          </Link>
        </p>
      </div>
    </div>
  );
}
