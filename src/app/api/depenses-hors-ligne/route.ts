import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { lireMontantSaisi } from "@/lib/argent";
import { aujourdhuiBenin, estDateValide } from "@/lib/dates";
import { validerDepense } from "@/lib/depenses";
import { supprimerPhoto, televerserPhoto } from "@/lib/photos";
import { creerClientServeur } from "@/lib/supabase/server";
import { lireKilometrage } from "@/lib/vehicules";

// Reçoit une dépense saisie sans réseau, au retour de la connexion. Idempotent grâce à cle_client :
// une dépense déjà reçue répond « ok » sans être enregistrée une deuxième fois.
export async function POST(requete: Request) {
  // Protection contre l'envoi depuis un autre site (le navigateur indique toujours l'origine d'un envoi).
  const origine = requete.headers.get("origin");
  const hote = requete.headers.get("x-forwarded-host") ?? requete.headers.get("host");
  if (!origine || !hote || new URL(origine).host !== hote) return NextResponse.json({ erreur: "Origine refusée." }, { status: 403 });

  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ erreur: "Reconnectez-vous pour envoyer vos dépenses." }, { status: 401 });

  let donnees: FormData;
  try {
    donnees = await requete.formData();
  } catch {
    return NextResponse.json({ erreur: "Envoi illisible." }, { status: 400 });
  }
  // Une dépense saisie sans réseau peut dater de la veille : on accepte jusqu'à demain (décalage horaire).
  const v = validerDepense(donnees, aujourdhuiBenin(new Date(Date.now() + 86_400_000)), {
    lireMontant: lireMontantSaisi,
    lireKilometrage,
    estDate: estDateValide,
  });
  if (!v.ok) return NextResponse.json({ erreur: v.erreur }, { status: 400 });
  if (!v.depense.cle_client) return NextResponse.json({ erreur: "Clé manquante." }, { status: 400 });

  const { data: deja } = await supabase.from("depenses").select("id").eq("cle_client", v.depense.cle_client).maybeSingle();
  if (deja) return NextResponse.json({ id: deja.id, doublon: true });

  const envoi = await televerserPhoto(supabase, "recu", donnees.get("justificatif"));
  if (envoi && "erreur" in envoi) return NextResponse.json({ erreur: envoi.erreur }, { status: 503 });

  const { data, error } = await supabase
    .from("depenses")
    .insert({ ...v.depense, justificatif_chemin: envoi?.chemin ?? null })
    .select("id")
    .single();
  if (error) {
    await supprimerPhoto(supabase, envoi?.chemin);
    if (error.code === "23505") return NextResponse.json({ doublon: true });
    return NextResponse.json({ erreur: "Dépense refusée : vérifiez le véhicule et le montant." }, { status: 400 });
  }
  if (v.depense.kilometrage !== null) {
    await supabase
      .from("releves_km")
      .insert({ vehicule_id: v.depense.vehicule_id, kilometrage: v.depense.kilometrage, releve_le: v.depense.date_depense });
  }
  revalidatePath("/");
  revalidatePath("/depenses");
  revalidatePath(`/vehicules/${v.depense.vehicule_id}`);
  return NextResponse.json({ id: data.id });
}
