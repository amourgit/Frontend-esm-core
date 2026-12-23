# Inventaire fonctionnel RH

Référence : `docs/rh/instructions.md` (Frappe HR / ERPNext comme comportement, jamais
comme code ; paie exclue) et `docs/rh/ajustement.md` (modèle relationnel
Métier↔Emploi↔Poste↔Dimension↔Personne/Affectation). Ce document sert de baseline
pour les lots 0→7 et la passe de correction.

## Socle transverse

| Besoin | Lot | État |
|---|---|---|
| Architecture `domain/data/features`, ports async paginés, erreurs typées | 0 | fait (squelette + ports) |
| Données fictives persistées + reset, latence/échecs simulables | 0 | fait (localStorage, `latencyMs`, pas encore d'échec aléatoire) |
| Rôles + `AccessPolicy` + sélecteur dev | 0 | fait (7 rôles, matrice de base) |
| Recherche globale, actions par lot, import CSV, export | 7 | partiel (recherche par liste ; pas de recherche globale ni import CSV — écarts motivés dans SUIVI-RH) |
| Historique « qui/quoi/quand/pourquoi » sur chaque fiche | 1+ | fait (journal `AuditEvent` sur les actions sensibles, consultable dans Rapports) |
| Vue à date partout | 1 | partiel (tree/occupancy acceptent `at`, écrans dédiés à venir) |
| Simulation de réorganisation sans toucher le réel | 7 | fait (affectation hypothétique → conflits + occupation, sans persistance) |
| Moteur de circuits configurable (étapes, valideurs, délais, relances) | 2/7 | partiel (résolution de valideur par supervision/mandat ; pas de moteur configurable ni relances) |
| Détection de conflits (cumul, FTE, chevauchements, couverture) | 1/2 | partiel (`detectAssignmentConflicts`, commandes) |
| Personnalisation sans code (champs, formulaires, vues) | 7 | à faire (écart motivé : nécessite un service de métadonnées) |

## Domaines

| Domaine | Fonctions attendues | Lot | État |
|---|---|---|---|
| Organisation | explorateur Dimension illimité, organigramme de supervision, fiche structure | 1 | partiel (arbre à date + fiche dimension ; pas d'organigramme de supervision dédié) |
| Personnes | liste, dossier 360°, frise chronologique, genre (équité H/F) | 1 | fait (création, vue à date, historique, frise, genre) |
| Emplois | contrats, avenants, essai, statuts, fins | 1 | partiel (création, fin, statuts, **avenants** ; pas de période d'essai dédiée ; CDD ≤ 24 mois contrôlé) |
| Métiers | catalogue Job | 1 | fait (liste, recherche, création, activation) |
| Emplois / fonctions | référentiel `JobFunction` + liens N:N métier↔emploi et poste↔emploi | ajustement | fait (fonctions, liens datés, emploi principal unique, emploi exercé sur affectation) |
| Postes | catalogue, vacance, occupation, intérims | 1 | fait (liste à date, fiche, affectation, clôture) |
| Affectations | affecter/clôturer, primaire unique, FTE | 1 | fait (commandes + écrans poste/personne ; pas d'écran dédié) |
| Mandats | mandats datés dans Dimension | 1 | fait (création, clôture, affichage personne) |
| Mon espace | profil, emplois, affectations, demandes, soldes, temps, objectifs, formations, documents | 2 | partiel (emplois/affectations/mandats, soldes et demandes de congé ; temps/objectif/formations/documents plus tard) |
| Mon équipe / Validations | présence, couverture, boîte unique, lot, délégation, motifs | 2 | partiel (équipe par supervision + manager, boîte de validation congés ; pas de présence ni lot/délégation) |
| Congés | demandes, soldes, types, politiques, fériés, calendrier | 2 | partiel (types avec acquisition légale et SLA de décision, allocations, demandes, soldes, 16 fériés, demi-journée ; pas de calendrier dédié) |
| Temps | pointages, feuilles, plannings, rotations, HS, anomalies | 3 | partiel (types d'horaire, affectations datées, pointages IN/OUT, présence, demandes de validation/correction, **heures supplémentaires avec majorations +25 %/+50 %** ; pas de feuille de temps ni rotation) |
| Recrutement | besoins, offres, candidatures kanban, entretiens, grilles, décisions | 4 | partiel (offres datées, candidatures à étapes, entretiens, embauche → Person+Employment + onboarding auto, clôture au quota ; pas de kanban ni grilles d'évaluation) |
| Parcours | intégration, mobilité, départ, tâches | 4 | partiel (tâches ONBOARDING auto à l'embauche, **OFFBOARDING auto à la fin de contrat** avec motif/préavis et dossier disciplinaire si licenciement ; pas de checklist métier dédiée) |
| Performance | cycles, objectifs, auto-évaluation, retours, calibrage | 5 | partiel (cycles, objectifs par affectation/mandat, **auto-évaluation + circuit manager→DRH→direction** ; pas de calibrage ni campagne) |
| Talents | compétences, certifications, formations, carrières, succession | 5 | partiel (compétences et certifications par personne, **plans de succession** sur postes ; pas de formations ni carrières) |
| Frais | notes de frais, missions, avances (demande/validation) | 6 | partiel (notes de frais imputées à une affectation, circuit DRAFT→PAID ; pas d'avances) |
| Documents | modèles, attestations, échéances, signature | 6 | partiel (documents rattachés personne/emploi, types et dates ; pas de modèles ni signature) |
| Relations | réclamations, discipline, confidentialité, santé & sécurité | 6 | partiel (dossiers à étapes, **confidentiels cloisonnés aux rôles RH**, AT/maladies pro. avec échéance CNSS et alerte de retard ; pas de workflow RH dédié) |
| Rapports | effectifs, postes, absentéisme, rotation, exports | 7 | partiel (effectifs, postes, congés, **ETP, turnover, absentéisme, H/F, journal d'audit, santé-sécurité, délai recrutement, HS, export CSV effectif** ; pas d'exports BI) |
| Paramètres | types, règles, circuits, champs/formulaires, numérotation | 7 | partiel (types de congé et horaires administrés dans leurs écrans ; pas de page paramètres globale) |

## Écarts assumés et limites connues

- Pas d'organigramme de supervision dédié (la chaîne est visible sur la fiche poste).
- Pas de période d'essai dédiée (statuts et fins couverts).
- `Position.jobId` reste le métier de rattachement principal ; les fonctions
  (`JobFunction`) portent la relation N:N métier↔emploi↔poste d'`ajustement.md`.
- Matrice des rôles **active** en démo (`SUPERUSER_MODE = false`, repli
  `hr-responsible`) — à recâbler sur les habilitations réelles du backend.
- Écarts assumés (hors périmètre frontend) : paie, LMS, GED réelle, signatures,
  notifications, SSO/annuaire, moteur de workflows configurable, formulaires
  dynamiques, recherche globale, import CSV, exports BI, page Paramètres globale.
- Limites connues : taux horaires non stockés (la paie calcule le montant des
  majorations) ; distinction DRH/direction dans le circuit d'évaluation assurée
  par habilitation `administer` (pas de rôle « direction » dédié) ; les
  acquisitions mensuelles de congé au-delà de la première année relèvent du
  moteur de paie/temps (port externe).
