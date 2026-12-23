# Inventaire fonctionnel RH

Référence : `docs/rh/instructions.md` (Frappe HR / ERPNext comme comportement, jamais
comme code ; paie exclue). Ce document sert de baseline pour les lots 0→7.

## Socle transverse

| Besoin | Lot | État |
|---|---|---|
| Architecture `domain/data/features`, ports async paginés, erreurs typées | 0 | fait (squelette + ports) |
| Données fictives persistées + reset, latence/échecs simulables | 0 | fait (localStorage, `latencyMs`, pas encore d'échec aléatoire) |
| Rôles + `AccessPolicy` + sélecteur dev | 0 | fait (7 rôles, matrice de base) |
| Recherche globale, actions par lot, import CSV, export | 7 | partiel (recherche par liste ; pas de recherche globale ni import CSV — écarts motivés dans SUIVI-RH) |
| Historique « qui/quoi/quand/pourquoi » sur chaque fiche | 1+ | partiel (dates métier, pas encore d'audit) |
| Vue à date partout | 1 | partiel (tree/occupancy acceptent `at`, écrans dédiés à venir) |
| Simulation de réorganisation sans toucher le réel | 7 | fait (affectation hypothétique → conflits + occupation, sans persistance) |
| Moteur de circuits configurable (étapes, valideurs, délais, relances) | 2/7 | partiel (résolution de valideur par supervision/mandat ; pas de moteur configurable ni relances) |
| Détection de conflits (cumul, FTE, chevauchements, couverture) | 1/2 | partiel (`detectAssignmentConflicts`, commandes) |
| Personnalisation sans code (champs, formulaires, vues) | 7 | à faire (écart motivé : nécessite un service de métadonnées) |

## Domaines

| Domaine | Fonctions attendues | Lot | État |
|---|---|---|---|
| Organisation | explorateur Dimension illimité, organigramme de supervision, fiche structure | 1 | partiel (arbre à date + fiche dimension ; pas d'organigramme de supervision dédié) |
| Personnes | liste, dossier 360°, frise chronologique | 1 | fait (création, vue à date, historique, frise) |
| Emplois | contrats, avenants, essai, statuts, fins | 1 | partiel (création, fin, statuts ; pas d'avenants ni période d'essai dédiée) |
| Métiers | catalogue Job | 1 | fait (liste, recherche, création, activation) |
| Postes | catalogue, vacance, occupation, intérims | 1 | fait (liste à date, fiche, affectation, clôture) |
| Affectations | affecter/clôturer, primaire unique, FTE | 1 | fait (commandes + écrans poste/personne ; pas d'écran dédié) |
| Mandats | mandats datés dans Dimension | 1 | fait (création, clôture, affichage personne) |
| Mon espace | profil, emplois, affectations, demandes, soldes, temps, objectifs, formations, documents | 2 | partiel (emplois/affectations/mandats, soldes et demandes de congé ; temps/objectif/formations/documents plus tard) |
| Mon équipe / Validations | présence, couverture, boîte unique, lot, délégation, motifs | 2 | partiel (équipe par supervision + manager, boîte de validation congés ; pas de présence ni lot/délégation) |
| Congés | demandes, soldes, types, politiques, fériés, calendrier | 2 | partiel (types, allocations, demandes, soldes, fériés, demi-journée ; pas de politiques ni calendrier dédié) |
| Temps | pointages, feuilles, plannings, rotations, HS, anomalies | 3 | partiel (types d'horaire, affectations datées, pointages IN/OUT, présence du jour/mois, demandes de validation/correction de pointage ; pas de feuille de temps ni rotation) |
| Recrutement | besoins, offres, candidatures kanban, entretiens, grilles, décisions | 4 | partiel (offres datées, candidatures à étapes, entretiens, embauche → Person+Employment, clôture au quota ; pas de kanban ni grilles d'évaluation) |
| Parcours | intégration, mobilité, départ, tâches | 4 | partiel (tâches ONBOARDING/MOBILITY/OFFBOARDING par emploi ; pas de génération automatique à l'embauche) |
| Performance | cycles, objectifs, auto-évaluation, retours, calibrage | 5 | partiel (cycles, objectifs par affectation/mandat, évaluations notées à 3 états ; pas de calibrage ni campagne) |
| Talents | compétences, certifications, formations, carrières, succession | 5 | partiel (compétences et certifications par personne ; pas de formations, carrières ni succession) |
| Frais | notes de frais, missions, avances (demande/validation) | 6 | partiel (notes de frais imputées à une affectation, circuit DRAFT→PAID ; pas d'avances) |
| Documents | modèles, attestations, échéances, signature | 6 | partiel (documents rattachés personne/emploi, types et dates ; pas de modèles ni signature) |
| Relations | réclamations, discipline, confidentialité | 6 | partiel (dossiers à étapes avec flag confidentiel ; pas de workflow RH dédié) |
| Rapports | effectifs, postes, absentéisme, rotation, exports | 7 | partiel (indicateurs effectifs/postes/congés ; pas d'absentéisme détaillé, rotation ni exports) |
| Paramètres | types, règles, circuits, champs/formulaires, numérotation | 7 | partiel (types de congé et horaires administrés dans leurs écrans ; pas de page paramètres globale) |

## Écarts assumés du lot 1

- Pas d'organigramme de supervision dédié (la chaîne est visible sur la fiche poste).
- Pas d'avenants d'emploi ni de période d'essai dédiée (statuts et fins couverts).
- Pas de circuit de validation réel (lot 2) : `requestLeave`/`validateRequest`
  renvoient `UNAVAILABLE`.
- Données démo fictives non protégées ; `SUPERUSER_MODE` actif dans
  `data/demo/access.ts` pour les tests — à retirer avant production.
- La paie, les congés, le temps, le recrutement, la performance, les talents,
  les frais, les documents, les relations, les rapports et le paramétrage
  restent aux lots 2→7.
