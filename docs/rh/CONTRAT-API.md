# Contrat d’API RH (proposition)

Établi à partir de `src/data/ports/index.ts`, qui reste la **source des formes** (entrées et sorties typées). Le front n’appelle que ces ports : brancher un serveur consiste à en écrire un adaptateur, à côté de `data/demo`.

## Conventions proposées
- Lecture : `GET /rh/v1/<ressource>` avec `page`, `pageSize`, filtres ; réponse `{ items, total }`.
- Commande : `POST /rh/v1/commands/<nom>` avec le corps typé de la commande.
- Dates : `AAAA-MM-JJ`. Identifiants opaques, attribués par le serveur.
- Erreurs : 400 validation, 403 droit, 404 absent, 409 conflit, avec un message lisible.
- Écritures : en-tête anti-CSRF, clé d’idempotence, et version de l’objet pour refuser une écriture périmée.

## Ce que le serveur doit imposer
Aujourd’hui ces règles vivent dans la démonstration, et les droits sont surtout contrôlés à l’écran : **le serveur ne doit rien tenir pour acquis**.

1. L’acteur vient de la session, jamais du corps (`actorEmploymentId` est à ignorer).
2. Personne ne décide sa propre demande ; seul le valideur de l’étape courante décide.
3. Les étapes d’un circuit sont figées à la création de la demande.
4. Congés : solde suffisant, pas de chevauchement, jours de repos et fériés, portée (personne, relation, affectation), une seule attribution par période.
5. Poste : affectation refusée s’il n’est pas actif, si la capacité est atteinte, ou hors Dimension contre sa règle ; fiche verrouillée pendant sa validation.
6. Contrat : type connu et actif, durée maximale.
7. Modifications à date d’effet : appliquées par le serveur à la date, pas à la lecture.
8. Chaque écriture produit un événement d’audit, dans la même transaction.
9. Fichiers : téléversement séparé, type et taille contrôlés, lien signé ; jamais dans l’objet.
10. Données sensibles (dossiers disciplinaires, incidents, documents) : droit de lecture propre et accès journalisés.

## Lectures
| Ressource | Opérations |
|---|---|
| `Dimension` | `snapshot`, `templates`, `dimensions`, `getDimension`, `ancestors`, `children`, `path`, `tree`, `canAssignAt` |
| `Person` | `list`, `get` |
| `Employment` | `list`, `listByPerson`, `get` |
| `Job` | `list`, `get` |
| `JobFunction` | `list`, `get` |
| `JobEmployment` | `listByJob`, `listByFunction` |
| `PositionEmployment` | `list`, `listByPosition`, `listByFunction` |
| `Position` | `list`, `get`, `occupancy` |
| `Assignment` | `list`, `listByEmployment`, `listByPosition`, `get` |
| `Mandate` | `list`, `listByEmployment`, `listByDimension`, `get` |
| `LeaveType` | `list`, `get` |
| `LeaveAllocation` | `list`, `listByEmployment` |
| `LeaveRequest` | `list`, `listByEmployment`, `listPendingForApprover`, `get` |
| `Holiday` | `list`, `listBetween` |
| `Time` | `get`, `context` |
| `Checkin` | `list`, `listByEmployment` |
| `Attendance` | `list`, `get` |
| `AttendanceRequest` | `list`, `listByEmployment`, `get` |
| `OvertimeRequest` | `list`, `listByEmployment`, `get` |
| `JobOpening` | `list`, `get` |
| `JobApplication` | `list`, `get` |
| `JourneyTask` | `list`, `listByEmployment`, `get` |
| `ReviewCycle` | `list`, `get` |
| `Objective` | `list`, `listByCycle`, `get` |
| `Evaluation` | `list`, `listByCycle`, `get` |
| `Skill` | `list`, `listByPerson`, `get` |
| `Certification` | `list`, `listByPerson`, `get` |
| `ExpenseClaim` | `list`, `listByEmployment`, `get` |
| `HrDocument` | `list`, `listByPerson`, `get` |
| `RelationCase` | `list`, `get` |
| `AuditEvent` | `list`, `listByEntity` |
| `EmploymentAmendment` | `list`, `listByEmployment` |
| `WorkIncident` | `list`, `get` |
| `SuccessionPlan` | `list`, `listByPosition`, `get` |

## Commandes (85)

### Personnes et relations de travail
Droit attendu : administer rh.

`createPerson`, `updatePerson`, `createEmployment`, `endEmployment`, `createMandate`, `endMandate`, `decideProbation`, `createEmploymentAmendment`

### Organisation et postes
Droit attendu : administer rh.

`createJob`, `updateJob`, `createPosition`, `closePosition`, `assignPosition`, `createJobFunction`, `linkJobFunction`, `unlinkJobFunction`, `addPositionFunction`, `removePositionFunction`, `updateAssignment`, `closeAssignment`, `getPosteProfile`, `savePosteSection`, `cancelPosteScheduled`, `listPosteApprovals`, `setPosteLifecycle`, `endSchedule`

### Congés
Droit attendu : demander : soi ; décider : valideur désigné ; régler : administer conges.

`requestLeave`, `cancelLeaveRequest`, `createLeaveType`, `listApprovalCircuits`, `createApprovalCircuit`, `deleteApprovalCircuit`, `updateLeaveType`, `allocateLeave`

### Temps
Règles de résolution, de contrôle et de clôture : voir `TEMPS.md`.
Droit attendu : pointer : soi ; décider : valideur désigné ; planifier : administer temps.

`saveTimeNature`, `publishDayTemplate`, `publishWorkPattern`, `simulateSchedule`, `assignSchedule`, `setScheduleException`, `cancelScheduleException`, `swapShifts`, `saveWorkRule`, `grantRuleWaiver`, `saveTimePolicy`, `saveCoverageRequirement`, `saveHoliday`, `closeTimePeriod`, `checkIn`, `checkOut`, `requestAttendance`, `decideAttendanceRequest`, `requestOvertime`, `decideOvertimeRequest`

### Recrutement et parcours
Droit attendu : administer talents ou rh.

`listJourneyTemplates`, `createJourneyTemplate`, `updateJourneyTemplate`, `deleteJourneyTemplate`, `applyJourneyTemplate`, `createOpening`, `updateOpening`, `createApplication`, `advanceApplication`, `addInterview`, `hireApplication`, `createJourneyTask`, `updateJourneyTask`

### Performance et formation
Droit attendu : soi pour l’auto-évaluation ; sinon administer performance ou talents.

`listTraining`, `createTrainingCourse`, `updateTrainingCourse`, `enrollTraining`, `setTrainingStatus`, `createReviewCycle`, `transitionReviewCycle`, `createObjective`, `updateObjective`, `createEvaluation`, `submitSelfEvaluation`, `updateEvaluation`, `addSkill`, `addCertification`, `createSuccessionPlan`, `updateSuccessionPlan`

### Frais, documents, relations
Droit attendu : demander : soi ; décider : valideur désigné ; sinon administer.

`createExpenseClaim`, `submitExpenseClaim`, `decideExpenseClaim`, `createHrDocument`, `createRelationCase`, `transitionRelationCase`, `declareWorkIncident`, `updateWorkIncident`

### Référentiels
Droit attendu : administer rh.

`listReferences`, `saveReference`, `listContractTypes`, `saveContractType`, `getMatriculeFormat`, `saveMatriculeFormat`

### Autres
`validateRequest`

## À trancher avant de coder
- Les droits fins par commande (les lignes « Droit attendu » sont des propositions).
- La pagination : les écrans lisent désormais toutes les pages (`shared/list-all.ts`) ; à remplacer par une vraie pagination et des vues calculées côté serveur quand les volumes grossiront.
- Les vues composées (file « À traiter », soldes, annuaire) : calculées par le serveur plutôt qu’à l’écran.

## Mobilité (`data/ports/mobility.ts`)
Lectures : `config`, `list`, `get` (dossier complet), `preview` (simulation), `pendingFor`.
Commandes : `createMovement`, `submitMovement`, `decideMovementStep`, `reassignMovementStep`, `holdMovement`,
`cancelMovement`, `addMovementDocument`, `recordMovementDecision`, `executeMovement`, `extendMovement`,
`endMovement`, `linkMovements`, `saveMobilityConfig`.

Le backend doit garantir : exécution transactionnelle (groupe compris), journal en ajout seul, copie figée des
règles à la soumission, aucune décision sur son propre dossier, cloisonnement des types confidentiels, et les
droits de chaque commande. Voir `MOBILITE.md`.

Compléments : lectures `postings`, `notifications`, `reminders`, `previewBatch`, `file` ; commandes
`createPosting`, `setPostingStatus`, `applyToPosting`, `withdrawCandidacy`, `assessCandidacy`,
`selectCandidacy`, `createMovementBatch`, `submitBatch`, `approveBatchSteps`, `decideBatch`, `executeBatch`,
`issueAct`, `remindMovement`, `markNotificationRead`. Fichiers : envoi et lecture sous les droits du dossier.

## Recrutement — besoins (port `RecruitmentCommands`, lot R2a)

Implémenté en démonstration seulement ; le serveur doit refaire tous les contrôles.

| Commande | Effet | Règles |
| --- | --- | --- |
| `listRecruitmentNeeds` | besoins avec leur circuit figé | |
| `createRecruitmentNeed` | ouvre l’instruction | un seul besoin ouvert par poste ; circuit choisi par Dimension |
| `recordNeedActivity` | accord, refus ou réponse d’un service | justificatif pour un service saisi à la main ; motif si refus ; le demandeur n’approuve pas ; décision réservée à `validate` |
| `cancelRecruitmentNeed` | annule | refusé si une offre en découle |
| `saveProcessDefinition` | nouvelle version d’un circuit | `validate` |
| `createOpening` avec `needId` | offre issue du besoin | besoin approuvé, même poste, une offre à la fois |

### Voies d’un besoin (lot R2b)

`createPosting` et `createOpening` acceptent `needId`. Le serveur refuse : une voie exclue par la stratégie, une seconde voie de même nature en cours, plus de places que le besoin, et en « interne puis externe » une offre avant la clôture de l’appel et la décision sur ses candidatures. `selectCandidacy` et `hireApplication` refusent quand les places du besoin sont pourvues.

### Évaluation (lot R3a)

`getEvaluationBoard`, `saveEvaluationGrid`, `setOfferGrid`, `submitEvaluation`, sur la clé commune (`INTERNAL:…` / `EXTERNAL:…`). Le serveur refuse : une note hors 0–20 ou manquante, un évaluateur sans relation active ou candidat à l’offre, une candidature close ou en fonction, un changement de grille après la première note ; il masque à un candidat les notes de l’offre où il concourt.

### Commission et décision (lot R3b)

`setCommittee`, `recuseMember`, `recordDecision` (`validate`), `revokeDecision` (`validate`). Le serveur refuse : un candidat membre de la commission, une note d’un non-membre ou d’un récusé, plus de retenus que de places, un écart au classement sans motif, une seconde décision active, une annulation après engagement. `hireApplication` et `selectCandidacy` n’acceptent que les retenus d’une offre délibérée.

### Proposition (lot R3c)

`sendProposal`, `answerProposal`, `withdrawProposal` (voie externe). Le serveur refuse : une candidature close ou non retenue, une seconde proposition en cours, une échéance passée, un terme invalide, une réponse sans justificatif ou sur une proposition expirée. `hireApplication` exige l’acceptation dès qu’une proposition a été faite, au même contrat et aux mêmes dates.
