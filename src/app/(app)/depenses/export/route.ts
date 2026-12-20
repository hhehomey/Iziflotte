import { NextResponse } from "next/server";
import { aujourdhuiBenin } from "@/lib/dates";
import { bornesPeriode, lirePeriode } from "@/lib/depenses";
import { construireCsv, nomFichierExport, type LigneExport } from "@/lib/export-csv";
import { creerClientServeur } from "@/lib/supabase/server";

// Export CSV des dépenses de la période choisie (et du véhicule choisi). Lecture sous RLS : seulement
// les dépenses de l'utilisateur connecté. Toutes les lignes, par pages de 1 000.
export async function GET(requete: Request) {
  const params = new URL(requete.url).searchParams;
  const periode = lirePeriode(params.get("periode") ?? undefined);
  const vehicule = params.get("vehicule") ?? "";
  const aujourdhui = aujourdhuiBenin();
  const { debut, fin } = bornesPeriode(periode, aujourdhui);

  const supabase = await creerClientServeur();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new NextResponse("Reconnectez-vous.", { status: 401 });

  const lignes: LigneExport[] = [];
  for (let page = 0; page < 100; page++) {
    let q = supabase
      .from("depenses")
      .select("date_depense, libelle, montant, categorie, vehicule:vehicules(nom, immatriculation)")
      .order("date_depense")
      .order("cree_le")
      .order("id")
      .range(page * 1000, page * 1000 + 999);
    if (debut) q = q.gte("date_depense", debut);
    if (fin) q = q.lte("date_depense", fin);
    if (/^[0-9a-f-]{36}$/i.test(vehicule)) q = q.eq("vehicule_id", vehicule);
    const { data, error } = await q.returns<LigneExport[]>();
    if (error) return new NextResponse("L'export n'a pas abouti. Réessayez.", { status: 502 });
    lignes.push(...data);
    if (data.length < 1000) break;
  }

  return new NextResponse(construireCsv(lignes), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${nomFichierExport(debut, fin, aujourdhui)}"`,
      "cache-control": "private, no-store",
    },
  });
}
