-- IziFlotte — décision du 19 décembre 2026 : vidange tous les 5 000 km ou tous les 3 mois (le premier atteint).
-- Le rappel au kilométrage arrive à la tranche 5 ; ici, la fréquence par date passe de 6 à 3 mois.
update public.types_echeance
   set periodicite_mois = 3,
       aide = 'Tous les 5 000 km ou tous les 3 mois, au premier des deux atteint. Le rappel au kilométrage arrive bientôt.'
 where pays = 'BJ' and code = 'vidange';
