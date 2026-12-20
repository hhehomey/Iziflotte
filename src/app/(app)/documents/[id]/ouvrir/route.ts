import { NextResponse } from "next/server";
import { estUuid } from "@/lib/documents";
import { creerClientServeur } from "@/lib/supabase/server";

// Ouverture d'un document : lien temporaire (2 minutes) créé au moment du clic, après vérification
// que le document appartient bien à l'utilisateur connecté (RLS).
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pasTrouve = new NextResponse("Document introuvable.", { status: 404, headers: { "cache-control": "no-store" } });
  if (!estUuid(id)) return pasTrouve;
  const supabase = await creerClientServeur();
  const { data: doc } = await supabase.from("documents").select("chemin").eq("id", id).maybeSingle<{ chemin: string }>();
  if (!doc) return pasTrouve;
  const { data } = await supabase.storage.from("documents").createSignedUrl(doc.chemin, 120);
  if (!data?.signedUrl) return new NextResponse("Le document n'a pas pu être ouvert. Réessayez.", { status: 502, headers: { "cache-control": "no-store" } });
  return NextResponse.redirect(data.signedUrl, { status: 303, headers: { "cache-control": "no-store", "referrer-policy": "no-referrer" } });
}
