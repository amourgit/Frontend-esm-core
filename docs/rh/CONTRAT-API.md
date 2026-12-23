# Contrat API RH — frontend `@egen/esm-rh-app`

État : **lots 0→7 + deux passes de correction** (`ajustement.md` intégré :
référentiel professionnel Métier↔Emploi↔Poste, avenants, audit complet,
AT, succession, équité, règles gabonaises, matrice des rôles active ;
puis durcissement : heures supplémentaires majorées, auto-évaluation et
circuit manager→DRH→direction, offboarding automatique, droits légaux
injectés, SLA de validation, dossiers confidentiels cloisonnés). Le frontend ne dépend d'aucun
backend : `data/demo` fournit une implémentation figée des ports, `data/http`
est réservé et échoue explicitement (`UNAVAILABLE`) tant que les services ne
sont pas exposés.

## 1. Principes

- Les écrans n'appellent que les ports (`RhPorts.repositories`, `RhPorts.commands`,
  `RhPorts.access`) via SWR. Aucun écran ne contourne une commande métier par un CRUD.
- Les erreurs sont typées (`RhApiError`) : `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`,
  `VALIDATION`, `CONFLICT`, `UNAVAILABLE`.
- Les dates métier sont des `DateOnly` (`AAAA-MM-JJ`), sans heure ni fuseau.
- Les identifiants de Dimension sont des UUID ; le nom n'est jamais une clé.
- Aucun montant de salaire n'est exposé ni affiché.
- La paie est hors périmètre : le RH émet des demandes/états, il ne calcule rien.

## 1bis. Frontières de responsabilité (deep-research-report)

Le rapport (`docs/rh/deep-research-report.md`, §4/§5/§11) pose un noyau canonique
et des modules optionnels. Ce package `@egen/esm-rh-app` est le **frontend du
domaine RH** : il possède les données et règles RH, et consomme le reste via des
ports — il ne réimplémente jamais un service externe.

### Possédé par ce frontend (domaine RH)

- Noyau : `Person` (avec `gender`), `Employment` (contrat, employeur légal =
  Dimension, `managerEmploymentId`), `Job` (métier), `JobFunction` (emploi /
  fonction professionnelle), `Position`, `Assignment` (postes occupés,
  `primary`/`secondary`/`interim`, FTE, `functionId` = emploi exercé),
  `Mandate` — tout en effectif-dating, jamais d'écrasement.
- Référentiel professionnel (`ajustement.md`) : `JobEmployment` (Métier↔Emploi,
  N:N daté) et `PositionEmployment` (Poste↔Emploi, N:N daté, un seul
  `primary` actif par poste). `Position.jobId` reste le métier de rattachement
  principal pour compatibilité.
- Durcissement : `EmploymentAmendment` (avenants de contrat), `WorkIncident`
  (accidents du travail / maladies pro., échéance CNSS J+2), `SuccessionPlan`
  (postes critiques), `AuditEvent` (journal qui/quoi/quand sur actions
  sensibles), `GABON_LABOR_RULES` (CDD ≤ 24 mois, congés 2j/mois, maternité
  14 sem., HS +25/+50 %, 16 fériés).
- Dimensions : lecture du référentiel (snapshot) pour chemins, parents,
  `canAssignAt`, employeur légal ; le référentiel lui-même appartient au
  service Dimensions.
- Congés : types, allocations, demandes, soldes, fériés, valideur résolu par
  supervision de poste → mandat `responsible` (jamais le demandeur).
- Temps : types d'horaire, affectations d'horaire, pointages, présence calculée.
- Recrutement/parcours, performance, talents, frais, documents (métadonnées),
  relations, rapports, paramètres RH — aux lots 4→7.
- Toute donnée « dossier » est rattachée explicitement à `employmentId`
  (et `personId`/`positionId`/`dimensionId` quand pertinent) : on doit toujours
  pouvoir répondre « qui, pour quel poste, dans quel bureau, dans quel dossier ».

### Consommé ailleurs — NE PAS réimplémenter

| Besoin | Service / app responsable | Ce que le RH fait |
|---|---|---|
| Identité, SSO, utilisateur connecté | shell `@egen-civitas/esm-framework` + annuaire | lit `access.subject()` |
| Référentiel Dimensions complet | app/service Dimensions | lit `dimensions.snapshot()` |
| Paie, bulletins, cotisations, IRPP | service paie (hors périmètre RH) | rien — la paie est exclue |
| Notifications, e-mails, relances | service notifications | rien (côté frontend) |
| Stockage fichiers, GED, signatures | service documents/stockage | métadonnées + liens seulement |
| Contenus LMS, e-learning | service formation | suivi inscriptions/statuts |
| Badgeuses, terminaux de pointage | service temps | expose `checkins` en entrée |
| Recherche globale, annuaire public | apps shell | rien |

## 2. Ressources attendues

Les noms ci-dessous sont le contrat cible. Le backend pourra les exposer en REST,
GraphQL ou événementiel, à condition de préserver les invariants du domaine.

| Ressource | Port frontend | Contenu |
|---|---|---|
| `DimensionSnapshot` | `repositories.dimensions.snapshot()` | Templates, dimensions, relations hiérarchiques datées. |
| `Dimension` | `dimensions.dimensions/getDimension/ancestors/children/path/tree/canAssignAt` | Unités organisationnelles lues dans le référentiel. |
| `Person` | `repositories.persons` | Individu, dossier unique, matricule, contact, statut. |
| `Employment` | `repositories.employments` | Relation contractuelle avec un employeur légal (`legalEmployerDimensionId`). |
| `Job` | `repositories.jobs` | Métier : nature du travail, famille, niveau. |
| `JobFunction` | `repositories.jobFunctions` | Emploi / fonction professionnelle (référentiel). |
| `JobEmployment` | `repositories.jobEmployments` | Lien Métier↔Emploi (N:N, daté). |
| `PositionEmployment` | `repositories.positionEmployments` | Lien Poste↔Emploi (N:N, daté, `primary` unique actif). |
| `Position` | `repositories.positions` | Poste existant même vacant ; `occupancy` déduit vacant/occupé/interim. |
| `Assignment` | `repositories.assignments` | Occupation datée d'un poste avec `kind` (`primary`, `secondary`, `interim`), `fte` et `functionId` (emploi exercé). |
| `Mandate` | `repositories.mandates` | Responsabilité/fonction datée dans une Dimension. |
| `LeaveType` | `repositories.leaveTypes` | Type de congé : quota, LWP, délai, durée max, report, `accrualDaysPerMonth` (droit légal), `approvalSlaDays` (SLA de décision). |
| `LeaveAllocation` | `repositories.leaveAllocations` | Quota alloué à un emploi sur une période. |
| `LeaveRequest` | `repositories.leaveRequests` | Demande datée (`fromDate`/`toDate`, demi-journée), statut, valideur désigné. |
| `Holiday` | `repositories.holidays` | Jour férié déduisant des jours de congé. |
| `EmploymentAmendment` | `repositories.employmentAmendments` | Avenant de contrat : champ, avant/après, motif, date d'effet. |
| `WorkIncident` | `repositories.workIncidents` | Accident du travail / maladie pro. : survenue, échéance CNSS (J+2), déclaration datée. |
| `SuccessionPlan` | `repositories.successionPlans` | Plan de succession : successeur, préparation 1-5, statut. |
| `AuditEvent` | `repositories.auditEvents` | Journal d'audit : acteur, action, entité, horodatage, résumé. |
| `OvertimeRequest` | `repositories.overtimeRequests` | Demande d'heures supplémentaires : durée, période (DAY/NIGHT/WEEKEND), taux de majoration figé (+25 %/+50 %), valideur, décision. |

Filtres communs : pagination (`page`, `pageSize`), `search`, date de situation `at`.

## 3. Invariants à faire respecter par le backend

- Une personne peut avoir plusieurs emplois, affectations et mandats.
- Rien n'est écrasé : clôture (`endDate`, statut `ENDED`/`CLOSED`) puis création.
- `vacant`, `occupé`, `interim` sont **déduits** des affectations actives à une date.
- Une seule affectation `primary` par emploi et par date.
- La somme des `fte` des affectations actives d'un emploi ne dépasse pas 1 ETP.
- Aucun chevauchement sur un même poste occupé.
- Aucun cycle dans `Position.reportsToPositionId` (supervision).
- Une Dimension a au plus un parent hiérarchique actif à une date.
- Une Dimension fermée ou hors période refuse toute nouvelle affectation/mandat,
  tout en restant lisible dans l'historique.
- Le valideur d'une demande n'est jamais le demandeur ; si le poste supérieur est
  vacant, on remonte la supervision puis on cherche le mandat responsable dans la
  Dimension et ses ancêtres. Aucun valideur : blocage explicite.
- Un poste a au plus un `PositionEmployment` `primary` actif à une date ; un
  rattachement principal remplace l'ancien (jamais deux primaires actifs).
- Une affectation sur un poste multi-emplois exige `functionId` (emploi exercé),
  fonction liée au poste ; un seul PENDING de pointage/HS par jour et par emploi.
- Le taux de majoration HS est figé à la demande (+25 % jour, +50 % nuit 21h–6h
  et week-end, `GABON_LABOR_RULES`) ; personne ne valide sa propre demande.
- L'évaluation suit le circuit DRAFT→SELF_REVIEW→SUBMITTED→VALIDATED→APPROVED ;
  SUBMITTED exige la note du manager, l'auto-évaluation est réservée à
  l'emploi évalué ou au RH habilité.
- La fin de contrat (`TERMINATED`) exige le motif de départ et déclenche le
  parcours OFFBOARDING ; `DISMISSAL` ouvre un dossier disciplinaire confidentiel.
- Les dossiers relations `confidential` ne sont visibles que des rôles
  `hr-manager`/`hr-responsible` (NOT_FOUND sinon).
- `Assignment.functionId`, si fourni, doit référencer une fonction liée au poste
  (`PositionEmployment` actif) ; si le poste a plusieurs emplois associés et que
  `functionId` est absent, la commande est refusée (`VALIDATION`) — on n'infère
  jamais un emploi parmi plusieurs (ajustement.md §7.2).
- Un CDD ne peut excéder 24 mois (renouvellement inclus) sans dérogation
  (`GABON_LABOR_RULES.cddMaxMonths`).
- Les actions sensibles sont journalisées dans `AuditEvent` (acteur = emploi du
  sujet connecté, ou `null` pour le système).

## 4. Commandes attendues

| Commande frontend | Effet attendu | Erreurs métier |
|---|---|---|
| `createPerson` / `updatePerson` | Crée/met à jour un dossier personne. | `VALIDATION`. |
| `createEmployment` | Crée une relation contractuelle ; l'employeur légal doit être une dimension `is_legal_employer` en vigueur. | `NOT_FOUND`, `VALIDATION`. |
| `endEmployment` | Termine (`TERMINATED` + `endDate` + `reason` obligatoire + `noticeEndDate` optionnelle) ou suspend (`SUSPENDED`) un emploi. La fin génère automatiquement les tâches OFFBOARDING (entretien de sortie, attestation, passation, matériel/accès, solde de tout compte) et, en cas de `DISMISSAL`, un dossier disciplinaire confidentiel. | `NOT_FOUND`, `VALIDATION`. |
| `createJob` / `updateJob` | Catalogue des métiers (code unique, activation). | `NOT_FOUND`, `CONFLICT` (code), `VALIDATION`. |
| `createPosition` | Crée un poste dans une dimension assignable, avec supervision sans cycle. | `NOT_FOUND`, `VALIDATION`, `CONFLICT` (code, cycle, auto-supervision). |
| `closePosition` | Clôture un poste (`validTo`, statut `CLOSED`). | `NOT_FOUND`, `VALIDATION`. |
| `assignPosition` | Crée une affectation datée après vérification poste, dimension, chevauchements, primaire unique, FTE. | `NOT_FOUND`, `VALIDATION` (dimension non assignable, dates), `CONFLICT` (primaire, FTE, poste occupé). |
| `updateAssignment` | Avenant sur une affectation (kind, dates, FTE) avec revérification des invariants. | `NOT_FOUND`, `VALIDATION`, `CONFLICT`. |
| `closeAssignment` | Clôture une affectation (`endDate`, statut `ENDED`). | `NOT_FOUND`, `VALIDATION`. |
| `createMandate` | Crée un mandat daté dans une Dimension assignable. | `NOT_FOUND`, `VALIDATION`. |
| `endMandate` | Clôture un mandat. | `NOT_FOUND`, `VALIDATION`. |
| `requestLeave` | Crée une demande `PENDING` après vérification dates/type/délai/durée/solde/chevauchement ; le valideur est résolu par `resolveLeaveApprover` (supervision → remontée → mandat `responsible`, jamais le demandeur). | `NOT_FOUND`, `VALIDATION` (dates, type inactif, trop tôt, trop long, solde, chevauchement). |
| `validateRequest` | Approuve/rejette une demande `PENDING` ; refuse auto-validation et mauvais valideur désigné. | `NOT_FOUND`, `CONFLICT` (déjà traitée, pas le valideur, soi-même), `VALIDATION`. |
| `cancelLeaveRequest` | Annule une demande `PENDING`/`DRAFT` par son demandeur. | `NOT_FOUND`, `CONFLICT`. |
| `createLeaveType` / `updateLeaveType` | Catalogue des types de congé (code unique, quota, délais, activation). | `NOT_FOUND`, `CONFLICT` (code), `VALIDATION`. |
| `allocateLeave` | Alloue un quota de congé à un emploi sur une période. | `NOT_FOUND`, `VALIDATION`. |
| `createShiftType` / `updateShiftType` | Catalogue des types d'horaire. | `NOT_FOUND`, `CONFLICT`, `VALIDATION`. |
| `assignShift` / `endShiftAssignment` | Affectation datée d'un horaire à un emploi (sans chevauchement). | `NOT_FOUND`, `VALIDATION`, `CONFLICT`. |
| `checkIn` / `checkOut` | Pointage IN/OUT apparié sur l'emploi. | `NOT_FOUND`, `VALIDATION`, `CONFLICT`. |
| `requestAttendance` / `decideAttendanceRequest` | Demande de validation/correction de pointage ; valideur résolu comme les congés, motif obligatoire pour correction, pas d'auto-validation. | `NOT_FOUND`, `VALIDATION`, `CONFLICT`. |
| `requestOvertime` / `decideOvertimeRequest` | Demande d'HS (minutes, période DAY/NIGHT/WEEKEND) ; taux figé selon `GABON_LABOR_RULES` (+25 % jour, +50 % nuit 21h–6h et week-end) ; valideur résolu, pas d'auto-validation, un seul PENDING par jour. | `NOT_FOUND`, `VALIDATION`, `CONFLICT`. |
| `createOpening` / `updateOpening` | Offre datée sur une Dimension (quota, statut OPEN/FILLED). | `NOT_FOUND`, `CONFLICT` (code), `VALIDATION`. |
| `createApplication` / `advanceApplication` / `addInterview` | Candidature à étapes contrôlées (APPLIED→…→HIRED, REJECTED/WITHDRAWN) ; entretien planifié fait passer à INTERVIEW. | `NOT_FOUND`, `VALIDATION` (transition), `CONFLICT` (offre fermée). |
| `hireApplication` | Embauche : crée Person + Employment sur l'employeur légal choisi ; exige OFFER + offre ouverte ; clôt l'offre au quota. | `NOT_FOUND`, `VALIDATION`, `CONFLICT`. |
| `createJourneyTask` / `updateJourneyTask` | Tâches de parcours (ONBOARDING/MOBILITY/OFFBOARDING) par emploi. | `NOT_FOUND`, `VALIDATION`. |
| `createReviewCycle` / `transitionReviewCycle` | Cycle d'évaluation (DRAFT→OPEN→CLOSED, code unique). | `NOT_FOUND`, `CONFLICT`, `VALIDATION`. |
| `createObjective` / `updateObjective` | Objectif rattaché à une affectation OU un mandat (exclusif), progression 0-100. | `NOT_FOUND`, `VALIDATION`, `CONFLICT`. |
| `createEvaluation` / `submitSelfEvaluation` / `updateEvaluation` | Circuit d'évaluation : DRAFT→SELF_REVIEW (auto-évaluation du salarié)→SUBMITTED (note manager requise)→VALIDATED (DRH)→APPROVED (direction) ; auto-évaluation réservée à l'emploi évalué ou au RH habilité. | `NOT_FOUND`, `VALIDATION`, `CONFLICT`. |
| `addSkill` / `addCertification` | Compétences (niveau 1-5) et certifications (dates) à la personne. | `NOT_FOUND`, `VALIDATION`. |
| `createExpenseClaim` / `submitExpenseClaim` / `decideExpenseClaim` | Note de frais à l'emploi ; soumission imputée à une affectation avec valideur résolu ; circuit DRAFT→SUBMITTED→APPROVED/REJECTED→PAID ; pas d'auto-validation. | `NOT_FOUND`, `VALIDATION`, `CONFLICT`. |
| `createHrDocument` / `createRelationCase` / `transitionRelationCase` | Documents rattachés personne/emploi ; dossiers relations à étapes avec flag confidentiel. | `NOT_FOUND`, `VALIDATION`, `CONFLICT`. |
| `createEmploymentAmendment` | Avenant de contrat (champ `contractType`/`weeklyHours`/`positionTitle`/`managerEmploymentId`/`other`), appliqué à l'emploi. | `NOT_FOUND`, `VALIDATION`. |
| `declareWorkIncident` / `updateWorkIncident` | Déclaration AT/maladie pro. (échéance CNSS J+2), suivi de statut et déclaration CNSS datée. | `NOT_FOUND`, `VALIDATION`. |
| `createSuccessionPlan` / `updateSuccessionPlan` | Plan de succession sur poste (successeur, préparation 1-5, statut). | `NOT_FOUND`, `VALIDATION`. |
| `createJobFunction` | Fonction professionnelle du référentiel (code unique). | `NOT_FOUND`, `CONFLICT` (code), `VALIDATION`. |
| `linkJobFunction` / `unlinkJobFunction` | Lien Métier↔Emploi (N:N, daté). | `NOT_FOUND`, `CONFLICT` (doublon), `VALIDATION`. |
| `addPositionFunction` / `removePositionFunction` | Lien Poste↔Emploi ; `primary` unique actif (le nouveau principal dépossède l'ancien). | `NOT_FOUND`, `CONFLICT` (doublon), `VALIDATION`. |

État : **lots 2→7** — toutes les commandes ci-dessus sont implémentées dans
`data/demo`. La simulation de réorganisation (lot 7) est un calcul pur côté
client (`detectAssignmentConflicts` + `occupancyAt`), sans commande.

## 5. Événements et effets attendus

- `assignment.created/closed`, `mandate.created/ended` : rafraîchir listes, compteurs,
  occupation des postes et superviseurs.
- `dimension.changed` : invalider snapshots, arbres, chemins et habilitations par date.
- `request.submitted/validated/rejected` : mettre à jour boîtes de validation et soldes.
- Les événements ne doivent pas exposer de données personnelles dans des logs.

## 6. Droits (`AccessPolicy`)

Rôles : `employee`, `manager`, `hr-manager`, `hr-responsible`, `recruiter`, `trainer`,
`auditor`. Le backend doit renvoyer des droits par ressource/sujet ; l'UI ne doit jamais
se fier au seul rôle affiché.

- `employee` : son espace, ses objets (`person`, `employment`, `assignment`, `mandate`),
  demandes de congé.
- `manager` : équipe, validations, lecture RH opérationnelle.
- `hr-manager` / `hr-responsible` : administration RH ; `administer` réservé à
  `hr-responsible`/paramétrage.
- `recruiter` : postes, talents, recrutement.
- `trainer` : talents, formations.
- `auditor` : lecture seule.

Les dossiers relations `confidential` ne sont retournés que pour les rôles
gestion RH (`hr-manager`, `hr-responsible`) — masqués en `NOT_FOUND` aux autres
(employé, manager, auditeur, recruteur, formateur).

La matrice `AccessPolicy` est **active** en démo (`SUPERUSER_MODE = false`) ; le
rôle de repli est `hr-responsible` (outil de gestion). `auditor` conserve la vue
complète en lecture seule — il n'a aucune action non-view.

## 7. Dimension : branchement futur

L'annexe A est un **snapshot figé** (`src/data/demo/dimensions.snapshot.json`) lu par
`DimensionRepository`. Ce n'est **pas** le système `meta.dimensions` du Core (contexte
d'affichage) : on ne transforme pas ces structures en instances du contexte et on ne
modifie pas sa configuration.

Pour brancher la source commune plus tard :

1. conserver `DimensionRepository` comme port unique côté RH ;
2. remplacer `data/demo` par un adaptateur `data/http` qui appelle le microservice
   référentiel Dimension (sync ou snapshot) ;
3. mapper `Template/Instance/Assignment` du référentiel vers `DimensionSnapshot`
   (`templates`, `dimensions`, `relations`) sans changer les écrans ;
4. garder la validation à l'import (unicité, références, parents autorisés, dates,
   cycles, parent unique à une date).

## 8. Non-périmètre explicite

- Paie, bulletins, rémunérations, comptabilité, virements.
- Authentification (Keycloak), comptes/annuaire (midPoint/OpenLDAP), autorisations
  techniques (SpiceDB), projets, messagerie, dossiers médicaux.
