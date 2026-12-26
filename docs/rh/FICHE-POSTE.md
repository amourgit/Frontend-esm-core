# Fiche de poste

Code : `packages/apps/esm-rh-app/src/domain/poste/` (règles) et `features/postes/fiche/` (écran).

- **Schéma** (`schema.ts`) : les blocs et leurs champs. Ajouter un champ ou un bloc = ajouter des données, sans écran à écrire.
- **Référentiel** : intitulé, code, Dimension, hiérarchie et titulaires restent sur `Position` et `Assignment` ; la fiche les affiche sans les recopier.
- **Listes** : chaque champ à choix est complétable dans Paramétrage.
- **Versions** : chaque modification et chaque changement d'état crée une version datée, avec son motif.
- **Cycle de vie** : brouillon → validation → approuvé → actif ; suspendu, gelé, à supprimer, supprimé, archivé.
- **Règles appliquées** : une affectation est refusée si le poste n'est pas actif ou si sa capacité est atteinte (l'intérim est hors capacité).

## Pas encore fait
- Le métier et l'emploi du référentiel ne sont pas affichés dans le bloc « Référentiel professionnel ».
- La validation d'un poste n'utilise pas les circuits configurables ni des rôles distincts.
- « Affectation hors Dimension » est enregistrée mais pas contrôlée.
- Pas de versions avec date d'effet future, ni de pièces jointes.
- Données de démonstration seulement (`data/demo/history.ts`), sans backend.
