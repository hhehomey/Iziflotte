import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { ajouterJours, aujourdhuiBenin } from "@/lib/dates";
import { envoyerEmail } from "@/lib/resend";
import { creerClientService } from "@/lib/supabase/service";
import { executerAlertes, type Acces, type EcheanceOuverte, type Reservation } from "@/lib/tache-alertes";
import { executerRapports, type AccesRapport } from "@/lib/rapport-mensuel";

// Tâche quotidienne (Vercel Cron, voir vercel.json). Vercel envoie « Authorization: Bearer <CRON_SECRET> ».
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const URL_APP = "https://app.iziflotte.com";

function autorise(requete: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || secret.length < 16) return false;
  const attendu = Buffer.from(`Bearer ${secret}`);
  const recu = Buffer.from(requete.headers.get("authorization") ?? "");
  return recu.length === attendu.length && timingSafeEqual(recu, attendu);
}

export async function GET(requete: Request) {
  if (!autorise(requete)) return NextResponse.json({ erreur: "non autorisé" }, { status: 401 });

  const db = creerClientService();
  const aujourdhui = aujourdhuiBenin();

  // Toutes les requêtes ci-dessous filtrent par propriétaire : le client service ignore la RLS.
  const acces: Acces = {
    async comptesAvecAlertes() {
      const { data, error } = await db.from("comptes").select("id, delais_alerte").eq("alertes_email", true).range(0, 4999);
      if (error) throw error;
      return data;
    },
    async donneesCompte(id) {
      const [echeances, releves, deja] = await Promise.all([
        db
          .from("echeances")
          .select("id, vehicule_id, libelle, date_limite, montant_prevu, km_limite, vehicule:vehicules!inner(nom, immatriculation)")
          .eq("proprietaire", id)
          .eq("statut", "ouverte")
          .is("vehicules.archive_le", null)
          .returns<EcheanceOuverte[]>(),
        db.from("releves_km").select("vehicule_id, kilometrage, releve_le").eq("proprietaire", id).gte("releve_le", ajouterJours(aujourdhui, -200)),
        db.from("alertes_envoyees").select("proprietaire, echeance_id, palier").eq("proprietaire", id).eq("canal", "email"),
      ]);
      if (echeances.error || releves.error || deja.error) throw echeances.error ?? releves.error ?? deja.error;
      return { echeances: echeances.data, releves: releves.data, deja: deja.data };
    },
    async emailDe(id) {
      const { data, error } = await db.auth.admin.getUserById(id);
      if (error || !data.user?.email_confirmed_at) return null;
      return data.user.email ?? null;
    },
    async reserver(lignes) {
      const { data, error } = await db
        .from("alertes_envoyees")
        .upsert(lignes, { onConflict: "echeance_id,palier,canal", ignoreDuplicates: true })
        .select("proprietaire, echeance_id, palier");
      if (error) throw error;
      return data as Reservation[];
    },
    async liberer(lignes) {
      for (const l of lignes) {
        await db.from("alertes_envoyees").delete().eq("proprietaire", l.proprietaire).eq("echeance_id", l.echeance_id).eq("palier", l.palier).eq("canal", "email");
      }
    },
    envoyer: envoyerEmail,
  };

  const bilan = await executerAlertes(acces, aujourdhui, URL_APP);

  // Rapport mensuel (début de mois seulement). Mêmes règles : filtre par propriétaire, réservation avant l'envoi.
  const accesRapport: AccesRapport = {
    async comptesAvecRapport() {
      const { data, error } = await db.from("comptes").select("id").eq("rapport_mensuel", true).range(0, 4999);
      if (error) throw error;
      return data;
    },
    async donnees(id, debut, fin) {
      const [vehicules, depenses, echeances] = await Promise.all([
        db.from("vehicules").select("id, nom, immatriculation").eq("proprietaire", id).is("archive_le", null).order("nom"),
        db.from("depenses").select("vehicule_id, montant").eq("proprietaire", id).gte("date_depense", debut).lte("date_depense", fin).range(0, 49999),
        db.from("echeances").select("id, vehicule_id, libelle, date_limite, montant_prevu").eq("proprietaire", id).eq("statut", "ouverte"),
      ]);
      if (vehicules.error || depenses.error || echeances.error) throw vehicules.error ?? depenses.error ?? echeances.error;
      return { vehicules: vehicules.data, depenses: depenses.data, echeances: echeances.data };
    },
    emailDe: acces.emailDe,
    async reserver(id, mois) {
      const { data, error } = await db
        .from("rapports_envoyes")
        .upsert({ proprietaire: id, mois }, { onConflict: "proprietaire,mois", ignoreDuplicates: true })
        .select("id");
      if (error) throw error;
      return data.length > 0;
    },
    async liberer(id, mois) {
      await db.from("rapports_envoyes").delete().eq("proprietaire", id).eq("mois", mois);
    },
    envoyer: envoyerEmail,
  };
  const rapports = await executerRapports(accesRapport, aujourdhui, URL_APP);

  // Le bilan ne contient que des nombres : aucune donnée de gestionnaire dans les journaux.
  console.log("alertes", aujourdhui, bilan, "rapports", rapports);
  return NextResponse.json({ jour: aujourdhui, ...bilan, rapports });
}
