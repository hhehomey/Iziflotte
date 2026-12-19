import { createRequire } from "node:module";
import { spawn, execSync } from "node:child_process";
const { chromium } = createRequire(import.meta.url)("playwright");
const B = "http://localhost:3300";
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
function demarrer() {
  const s = spawn("npx", ["next", "start", "-p", "3300"], { cwd: "/home/claude/iziflotte", stdio: "ignore", detached: true });
  return s;
}
let serveur = demarrer(); await attendre(5000);
const journal = [];
const navigateur = await chromium.launch();
const ctx = await navigateur.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.goto(`${B}/connexion`);
await page.waitForFunction(async () => (await navigator.serviceWorker.getRegistration())?.active?.state === "activated", null, { timeout: 30000 });
await attendre(1500);
journal.push("1. Service worker actif, page hors ligne gardée");
await page.evaluate(() => {
  localStorage.setItem("iziflotte:vehicules", JSON.stringify({ utilisateur: "u1", vehicules: [{ id: "11111111-1111-4111-8111-111111111111", nom: "Hilux livraison", immatriculation: "AB 1234 RB" }] }));
});

// Coupure : le serveur ne répond plus.
try { process.kill(-serveur.pid); } catch {}
try { execSync("pkill -f 'next-server|next start'"); } catch {}
await attendre(1500);
await page.goto(`${B}/vehicules`).catch((e) => journal.push("goto: " + e.message.split("\n")[0]));
await page.getByRole("heading", { name: "Noter une dépense" }).waitFor({ timeout: 15000 });
journal.push("2. Serveur injoignable : /vehicules ouvre la page de saisie sans réseau");
await page.getByLabel("Montant (FCFA)").fill("35 000");
await page.getByLabel(/Kilométrage/).fill("125 400");
await page.getByLabel(/Détail/).fill("Plein gasoil");
const erreurs = [];
page.on("console", (m) => { if (m.type() === "error") erreurs.push(m.text()); });
page.on("pageerror", (e) => erreurs.push("pageerror: " + e.message));
await page.getByRole("button", { name: "Garder la dépense" }).click();
await page.getByText("En attente d'envoi (1)").waitFor({ timeout: 10000 });
journal.push("3. Dépense gardée dans le téléphone : « En attente d'envoi (1) »");
await page.screenshot({ path: "/home/claude/scripts/hors-ligne.png", fullPage: true });

// Retour du réseau : on simule l'API (pas de Supabase ici) et on vérifie l'envoi automatique.
serveur = demarrer(); await attendre(5000);
const recues = [];
await page.route("**/api/depenses-hors-ligne", async (route) => {
  const corps = route.request().postData() ?? "";
  recues.push(/name="cle_client"\r\n\r\n([0-9a-f-]{36})/.test(corps) && /name="montant"\r\n\r\n35000/.test(corps));
  await route.fulfill({ status: 200, contentType: "application/json", body: '{"id":"x"}' });
});
await page.evaluate(() => window.dispatchEvent(new Event("online")));
await page.getByText("1 dépense envoyée.").waitFor({ timeout: 15000 });
journal.push(`4. Retour du réseau : envoi automatique (${recues.length} envoi, clé et montant corrects : ${recues.every(Boolean)}), file vide : ${(await page.getByText(/En attente d'envoi/).count()) === 0}`);
journal.push(`5. Erreurs dans la page : ${erreurs.length ? erreurs.join(" | ") : "aucune"}`);
console.log(journal.join("\n"));
await navigateur.close();
try { process.kill(-serveur.pid); } catch {}
