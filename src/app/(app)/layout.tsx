import { redirect } from "next/navigation";
import { HorsLigneApp } from "@/components/hors-ligne-app";
import { Logo } from "@/components/logo";
import { NavigationBas, NavigationLaterale } from "@/components/navigation";
import { creerClientServeur } from "@/lib/supabase/server";
import { seDeconnecter } from "../(auth)/actions";

// Pages propres à chaque compte : toujours rendues à la demande, jamais figées à la compilation.
export const dynamic = "force-dynamic";

export default async function MiseEnPageApp({ children }: { children: React.ReactNode }) {
  const supabase = await creerClientServeur();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");
  const { data: vehicules } = await supabase
    .from("vehicules")
    .select("id, nom, immatriculation")
    .is("archive_le", null)
    .order("nom");

  return (
    <div className="md:flex">
      <aside className="hidden md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:justify-between md:border-r md:border-bordure md:bg-white md:p-5 md:sticky md:top-0">
        <div className="space-y-8">
          <Logo hauteur={34} />
          <NavigationLaterale />
        </div>
        <div className="space-y-2 text-sm">
          <p className="truncate text-gris">{user.email}</p>
          <form action={seDeconnecter}>
            <button type="submit" className="lien">
              Se déconnecter
            </button>
          </form>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b border-bordure bg-white px-4 py-3 md:hidden">
          <Logo hauteur={30} />
          <form action={seDeconnecter}>
            <button type="submit" className="text-sm font-semibold text-gris">
              Déconnexion
            </button>
          </form>
        </header>
        <main className="mx-auto max-w-5xl px-4 pb-28 pt-6 md:px-8 md:pb-10">
          <HorsLigneApp utilisateur={user.id} vehicules={vehicules ?? []} />
          {children}
        </main>
      </div>

      <NavigationBas />
    </div>
  );
}
