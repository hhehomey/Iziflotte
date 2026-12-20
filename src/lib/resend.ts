import "server-only";

// Envoi d'un e-mail par l'API de Resend. La clé reste côté serveur (variable d'environnement).
// La clé d'idempotence évite un second envoi si la même requête est rejouée dans les 24 h.
export async function envoyerEmail(m: { a: string; sujet: string; html: string; texte: string; cle: string }) {
  const cleApi = process.env.RESEND_API_KEY?.trim();
  if (!cleApi) throw new Error("La variable RESEND_API_KEY est absente.");
  const reponse = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${cleApi}`, "Content-Type": "application/json", "Idempotency-Key": m.cle },
    body: JSON.stringify({
      from: process.env.ALERTES_EXPEDITEUR?.trim() || "IziFlotte <ne-pas-repondre@iziflotte.com>",
      to: [m.a],
      subject: m.sujet,
      html: m.html,
      text: m.texte,
    }),
  });
  if (!reponse.ok) throw new Error(`Resend a refusé l'envoi (code ${reponse.status}).`);
}
