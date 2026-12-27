# Modèle de données RH — sous-systèmes et sources de vérité

> Règle d'or : **une seule table de faits par sous-système**. Tout le reste
> est une projection calculée ou un journal d'audit — jamais de donnée
> dupliquée susceptible de diverger.

## Chaîne de valeur « temps & présence »

```
presenceSources ──► presenceEvents ──► presenceCheckins() ──► Checkin[]
 (points de capture)   (journal des          (projecteur domaine)   (projection)
                        événements, SEULE
                        source de vérité)
                                                  │
                                                  ▼
                                        computeAttendanceAt()
                                        → AttendanceRecord
                                        (plages, temps, retards)
```

- **`presenceEvents`** : seul stockage. `occurredAt` (réalité) vs `recordedAt`
  (capture), `sourceId`, `status` (`RECORDED` → `CONFIRMED`/`CANCELLED`),
  `recordedByEmploymentId` (agent réception), `checkinId` (lien vers la
  projection), `note`.
- **`Checkin`** : jamais persisté — `presenceCheckins(events, sources)` le
  projette à la volée. Consommé par `computeAttendanceAt` (assiduité, pages
  Temps/Bilan) et `checkins.list` (repository = projection filtrée).
- **`AttendanceRecord`** : calculé à la demande (congés, fériés, horaires,
  pointages) — pas de table.
- Commandes : `checkIn`/`checkOut` valident l'alternance sur la projection
  (`applyCheckin`) puis n'écrivent **qu'un événement** `CONFIRMED` ;
  `recordPresenceEvent` déclare un événement `RECORDED` (non consolidé) ;
  `cancelPresenceEvent` n'annule que les non consolidés (un `CONFIRMED` passe
  par une demande de correction).

## Sous-systèmes et leurs tables (DemoRhData)

| Sous-système | Tables (source de vérité) | Projections / dérivés |
| --- | --- | --- |
| Organisation | `dimensions` (snapshot JSON statique), `positions`, `jobFunctions`, `jobs`, `jobEmployments`, `positionEmployments` | `occupancyAt`, arbres, `PositionListItem.occupancy` |
| Personnes & emplois | `persons`, `employments` | `personDisplayName` ; `fullName` resynchronisé sur rename |
| Affectations | `assignments`, `mandates` | `activeAssignmentsAt`, `totalFteAt`, équipe (`team.ts`) |
| Temps & présence | `presenceSources`, `presenceEvents`, `shiftTypes`, `shiftAssignments`, `holidays`, `leaveTypes`, `leaveAllocations`, `leaveRequests`, `attendanceRequests`, `overtimeRequests` | `Checkin[]`, `AttendanceRecord[]`, soldes de congés |
| Recrutement | `openings`, `applications` | étapes validées par `canAdvanceStage` ; `journeyTasks` (ONBOARDING à l'embauche) |
| Performance | `reviewCycles`, `objectives`, `evaluations`, `skills`, `certifications` | — |
| Parcours | `journeyTemplates` (modèles) → `journeyTasks` (instances) | `tasksDue` (boîte de réception) |
| Admin | `expenseClaims`, `hrDocuments`, `relationCases`, `workIncidents`, `employmentAmendments` (journal), `auditEvents` (journal transverse) | — |
| Postes | `positions` + `posteProfiles` (fiches métier, extension) | `PosteProfile.sections` |
| Succession | `successors` | — |
| Formation | `trainingCourses`, `trainingEnrollments` | — |
| Paramétrage | `contractTypes?`, `references?`, `approvalCircuits?` | défauts domaine si absent (`DEFAULT_CONTRACT_TYPES`, `defaultReferences`) |

## Liens entre sous-systèmes (par id, jamais par copie)

- `employment.personId → persons.id` ; `employment.legalEmployerDimensionId → dimensions`
- `assignment.employmentId + positionId` ; `mandate.employmentId + dimensionId`
- `presenceEvent.employmentId → employments` ; `presenceEvent.sourceId → presenceSources` ;
  `presenceEvent.checkinId → Checkin.id (projection)` ; `recordedByEmploymentId → employments`
- `attendanceRequest/overtimeRequest/leaveRequest/expenseClaim.employmentId (+ assignmentId)`
- `objective/evaluation.cycleId + employmentId (+ assignmentId | mandateId, exclusif)`
- `opening.positionId → positions` (dimension et emplois déduits, jamais stockés)
- `application.openingId` ; `application.personId` optionnel jusqu'à l'embauche
- `hrDocument.personId? / employmentId?` ; `relationCase.personId` ; `workIncident.employmentId`
- `employmentAmendment.employmentId` (journal ; l'état courant vit sur `employments`)
- `auditEvent.entityType + entityId` (journal transverse)

## Cohérence des cycles de vie

- **Fin de contrat** (`endEmployment` TERMINATED) : clôture les `assignments`,
  `mandates`, `shiftAssignments` à `endDate` (postérieures → `CANCELLED`),
  passe `person.status = 'LEFT'` si plus aucun emploi non terminé, génère le
  parcours OFFBOARDING et le dossier disciplinaire si licenciement.
- **Embauche** (`createEmployment` / `hireApplication`) : `person.status`
  repasse `ACTIVE`, allocations congés légales accrues, tâches ONBOARDING.
- **Avenants** : `employmentAmendments` = journal ; l'état courant est appliqué
  sur `employments` (`contractType`, `weeklyHours`, `positionTitle`,
  `managerEmploymentId` — valeur précédente capturée).
- **Person** : `fullName` est un dénormalisé d'affichage resynchronisé quand
  `firstName`/`lastName` changent sans `fullName` explicite.

## Instantanés assumés (par conception, pas des doublons)

- `steps`/`approverChain`/`approverVia` sur les demandes (congés, pointages,
  HS, frais) : **figés à la création** selon le circuit alors en vigueur —
  l'historique de validation ne doit pas changer si le circuit évolue.
- `Employment.positionTitle` : intitulé propre au contrat (peut différer du
  poste, historisable par avenant).
- `JobApplication.firstName/lastName` : candidat externe sans `personId`
  tant qu'il n'est pas embauché.
