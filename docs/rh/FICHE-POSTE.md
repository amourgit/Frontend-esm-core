# Fiche de poste

Code : `packages/apps/esm-rh-app/src/domain/poste/` (règles) et `features/postes/fiche/` (écran).

- **Schéma** (`schema.ts`) : les blocs et leurs champs. Ajouter un champ ou un bloc = ajouter des données, sans écran à écrire.
- **Référentiel** : intitulé, code, Dimension, hiérarchie et titulaires restent sur `Position` et `Assignment` ; la fiche les affiche sans les recopier.
- **Listes** : chaque champ à choix est complétable dans Paramétrage.
- **Versions** : chaque modification et chaque changement d'état crée une version datée, avec son motif.
- **Cycle de vie** : brouillon → validation → approuvé → actif ; suspendu, gelé, à supprimer, supprimé, archivé.
- **Règles appliquées** : une affectation est refusée si le poste n'est pas actif ou si sa capacité est atteinte (l'intérim est hors capacité).

- **Validation** : avec un circuit « Validation des postes », un poste neuf naît en brouillon et seul le valideur de l’étape, jamais le demandeur, peut l’approuver.
- **Hors Dimension** : interdite, libre ou soumise à une référence de décision, selon la règle du poste.
- **Date d’effet** : un bloc peut être modifié pour plus tard ; la version naît à cette date.

## Pas encore fait
- Une modification prévue ne peut pas être annulée à l’écran.
- Les pièces jointes sont limitées à 300 Ko, faute de serveur.
- Les blocs restent modifiables pendant la validation.
- Données de démonstration seulement, sans backend.
