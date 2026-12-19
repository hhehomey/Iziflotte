import { Logo } from "@/components/logo";

export default function MiseEnPageAuth({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-8 px-4 py-10">
      <div className="flex justify-center">
        <Logo hauteur={44} />
      </div>
      <div className="carte">{children}</div>
      <p className="text-center text-sm text-gris">Votre flotte, toujours en règle.</p>
    </main>
  );
}
