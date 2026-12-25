# Plan fonctionnel RH

Principe : l'application n'impose aucune organisation. Types, règles et circuits sont des **données configurables** ; les domaines se parlent par identifiants et événements, sans dépendre les uns des autres.

## Vocabulaire
| Terme | Sens |
|---|---|
| Métier | famille du catalogue |
| Emploi | fonction du catalogue (`ajustement.md`) |
| Poste | siège dans une Dimension ; il ne prend jamais de congé |
| Relation de travail | contrat entre une personne et un employeur (`Employment`) |
| Affectation | relation de travail placée sur un poste, sur une période |

## Portée d'une absence
Aujourd'hui : droits et demandes portés par la relation de travail, qui survit aux mutations. Cible : portée réglable par type de congé (personne, relation de travail ou affectation), comme les absences « personne » ou « affectation » d'Oracle HCM.

## Étapes
| # | Étape | État |
|---|---|---|
| 1 | Libellé unique « personne — affectation » et vocabulaire | fait |
| 2 | Circuits de validation configurables (étapes, rôles, délais) communs aux congés, frais et autres demandes ; remplace `resolveLeaveApprover` codé en dur | fait (congés, frais, présence, heures supplémentaires) ; délais par étape faits (affichage, sans relance) |
| 3 | Types et politiques de congé complets : portée, acquisition, report, calendrier | portée (personne / relation de travail) et jours de repos faits ; report et modification faits ; acquisition mensuelle faite ; portée affectation à faire |
| 4 | Types de contrat, statuts, motifs : référentiels paramétrables | types de contrat, motifs de départ, catégories de documents et de dossiers faits ; statuts à faire |
| 5 | Parcours d'arrivée, mutation et départ à partir de modèles | modèles faits (arrivée et départ automatiques) ; mobilité automatique, modification et responsables faits |
| 6 | Avenants, essai, formations, succession (`deep-research-report.md`) | avenants existants, période d’essai et ses décisions faites ; formations (catalogue, inscriptions, validités) faites ; succession par poste faite |
| 7 | Navigation par tâche (personne, demandes à traiter, réglages) | pages Réglages et Parcours faites ; actions depuis la fiche et navigation ajustée faites |
