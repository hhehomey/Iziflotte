# IziFlotte

Votre flotte, toujours en règle. Suivi des échéances (assurance, taxes, visite technique, entretien) et des coûts des véhicules pour les PME de l'UEMOA.

- Contexte produit et règles : `CLAUDE.md`
- Plan de construction : `PLAN.md`
- Mise en route (Supabase, Vercel, DNS) : `docs/MISE-EN-ROUTE.md`
- Sécurité : `docs/RELECTURE-SECURITE.md`

```bash
npm install
cp .env.example .env.local   # puis renseigner les valeurs
npm run dev
npm test                     # calculs d'argent
npm run test:isolation       # après chaque nouveau SQL
```
