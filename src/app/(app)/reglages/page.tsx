import Link from "next/link";
import { FormulaireReglages } from "@/components/formulaire-reglages";
import { formaterDate } from "@/lib/dates";
import { DELAIS_PAR_DEFAUT } from "@/lib/alertes";
import { creerClientServeur } from "@/lib/supabase/server";
import { FormulaireSuppressionCompte } from "@/components/formulaire-suppression-compte";
import { enregistrerReglages, supprimerMonCompte } from "./actions";

export const metadata = { title: "Réglages" };

const PALIERS: Record<string, string> = { retard: "En retard", km_bientot: "Kilométrage proche", km_retard: "Kilométrage dépassé", j0: "Le jour même", j1: "La veille" };
const libellePalier = (p: string) => PALIERS[p] ?? `${p.slice(1)} jours avant`;

type Envoi = { id: string; palier: string; envoyee_le: string; echeance: { id: string; libelle: string; vehicule: { nom: string } | null } | null };

export default async function PageReglages() {
  const supabase = await creerClientServeur();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: compte } = await supabase.from("comptes").select("alertes_email, delais_alerte, rapport_mensuel").eq("id", user!.id).maybeSingle<{ alertes_email: boolean; delais_alerte: number[]; rapport_mensuel: boolean }>();
  // Historique : on n'affiche que le palier réellement annoncé (les délais « passés » marqués en même temps sont masqués).
  const { data: historique } = await supabase
    .from("alertes_envoyees")
    .select("id, palier, envoyee_le, echeance:echeances(id, libelle, vehicule:vehicules(nom))")
    .order("envoyee_le", { ascending: false })
    .limit(60)
    .returns<Envoi[]>();
  const lignes = dedoublonner(historique ?? []).slice(0, 15);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold">Réglages</h1>

      <section className="carte space-y-4">
        <div>
          <h2 className="text-xl font-bold">Alertes et rapport</h2>
          <p className="text-gris">
            Chaque matin, IziFlotte vous envoie un seul e-mail à <strong className="text-encre">{user!.email}</strong> s’il y a une échéance à préparer. Jamais deux fois la même alerte.
          </p>
        </div>
        <FormulaireReglages action={enregistrerReglages} alertesEmail={compte?.alertes_email ?? true} delais={compte?.delais_alerte ?? DELAIS_PAR_DEFAUT} rapportMensuel={compte?.rapport_mensuel ?? true} />
      </section>

      <section className="carte space-y-3">
        <h2 className="text-xl font-bold">Dernières alertes envoyées</h2>
        {lignes.length === 0 ? (
          <p className="text-gris">Aucune alerte envoyée pour l’instant.</p>
        ) : (
          <ul className="divide-y divide-bordure">
            {lignes.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  {l.echeance ? (
                    <Link href={`/echeances/${l.echeance.id}`} className="font-semibold hover:underline">
                      {l.echeance.libelle}
                    </Link>
                  ) : (
                    <span className="font-semibold">Échéance supprimée</span>
                  )}
                  <p className="truncate text-sm text-gris">
                    {l.echeance?.vehicule?.nom ?? ""} · {libellePalier(l.palier)}
                  </p>
                </div>
                <span className="shrink-0 text-sm text-gris">{formaterDate(l.envoyee_le.slice(0, 10))}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="carte space-y-3">
        <h2 className="text-xl font-bold">Mon compte</h2>
        <p className="text-gris">
          Vos données vous appartiennent. Elles ne sont ni vendues ni partagées. <a href="https://www.iziflotte.com/confidentialite" className="lien">Politique de confidentialité</a>
        </p>
        <details className="rounded-2xl border border-bordure p-4">
          <summary className="cursor-pointer font-semibold text-statut-retard">Supprimer mon compte</summary>
          <div className="mt-3">
            <FormulaireSuppressionCompte action={supprimerMonCompte} />
          </div>
        </details>
      </section>
    </div>
  );
}

// Plusieurs paliers enregistrés au même envoi pour une échéance → une seule ligne (le plus proche).
function dedoublonner(envois: Envoi[]): Envoi[] {
  const vus = new Map<string, Envoi>();
  const rang = (p: string) => (p === "retard" || p === "km_retard" ? -1 : p === "km_bientot" ? 0 : Number(p.slice(1)));
  for (const e of envois) {
    const cle = `${e.echeance?.id}-${e.envoyee_le.slice(0, 16)}`;
    const deja = vus.get(cle);
    if (!deja || rang(e.palier) < rang(deja.palier)) vus.set(cle, e);
  }
  return [...vus.values()];
}
