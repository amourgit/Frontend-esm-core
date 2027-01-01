# Suivi RH — `@egen/esm-rh-app`

> **Décision produit** : cette application est avant tout un **outil de
> gestion RH** pour les utilisateurs administrateurs/gestionnaires (droits
> de gestion), PAS une application grand public pour le personnel. Les
> écrans « Mon espace » / « Ma situation » (self-service salarié) sont
> conservés mais relégués en fin de navigation, dans leur propre groupe.
> La navigation est ordonnée : Pilotage → Organisation → Personnes →
> Gestion RH (Congés, Validations, Mon équipe, Temps, Recrutement,
> Performance, Frais & documents) → Rapports → Mon espace (salarié).

## Recrutement modulaire (30/12/2026)

🔒 **Verrou** : lot R4, services et formalités — `esm-rh-app` : `domain/process/`, `domain/recrutement/`, commandes de recrutement, embauche, pages Suivi et Blocages.

✅ Lot R3c (proposition) fait, verrou levé. **R3 est complet.**
- Suivi, offre externe : proposition (contrat, dates, quotité, échéance), réponse avec justificatif, retrait. Un refus clôt la candidature et la liste d’attente remonte.
- Dès qu’une proposition existe, l’embauche exige son acceptation, même contrat et mêmes dates ; le formulaire est pré-rempli.
- Interne : pas de proposition, le consentement reste dans le circuit de mobilité. Une proposition expirée ne clôt rien seule (« Retirer et clore »).
- Suite : R4, échanges avec les services externes, formalités préalables et conformité.

✅ Lot R3b (commission et décision) fait, verrou levé.
- Suivi, par offre : commission, récusation (les notes du récusé sortent), décision avec retenus et liste d’attente, procès-verbal figé, annulation motivée tant que personne n’est engagé.
- Une offre délibérée n’embauche (ou ne sélectionne) que ses retenus ; un désistement fait remonter la liste d’attente. Sans décision, rien ne change.
- Correctif séparé : au 1er janvier 2027, plus aucun droit de démonstration n’était « en cours » et l’historique des congés disparaissait (test rouge). La graine reste datée de 2026 : pas de droits 2027 en démonstration.
- Suite : R3c, proposition au candidat (conditions, réponse, expiration).

✅ Lot R3a (évaluation) fait, verrou levé.
- Suivi : choisir une offre affiche grille pondérée, saisie par évaluateur et classement, pour les deux voies.
- La grille d’une offre est copiée et figée à la première note ; ni candidat à l’offre, ni candidature close.
- Saisie par le gestionnaire au nom de l’évaluateur ; pas encore de commission désignée. La note /20 des appels internes (mobilité) reste distincte.
- Suite : R3b, commission, décision, liste d’attente et procès-verbal ; puis R3c, proposition.

✅ Lot R2c (tronc commun) fait, verrou levé.
- `domain/recrutement/trunk.ts` : offres et candidatures des deux voies avec des statuts communs ; écran `rh/recrutement/suivi` (lecture, filtres, renvoi vers l’écran de la voie).
- Décision : pas de fusion physique des données. Le tronc est une projection ; R3 rattachera évaluations et décisions à la clé commune (`INTERNAL:…` / `EXTERNAL:…`).
- Suite : R3, grilles d’évaluation, entretiens, commission et décision sur cette clé.

✅ Lot R2b (voies) fait, verrou levé.
- Depuis un besoin approuvé : appel interne (créé en brouillon, publié dans Mobilité) et/ou offre externe, selon la stratégie ; « interne puis externe » attend l’appel clos et les candidatures décidées.
- Les deux voies partagent les places du besoin (sélection interne et embauche contrôlées).
- Le délai avant ouverture externe n’est pas modélisé : c’est la clôture de l’appel qui fait foi.
- Offres et appels restent deux objets reliés au besoin ; leur fusion (migration des données) est le lot suivant.

✅ Lot R2a (Besoins) fait, verrou levé.
- `rh/recrutement/besoins` : demande, circuit (instruction RH → budget, réponse des finances saisie avec justificatif → décision), puis offre liée au besoin.
- Circuit par Dimension par le port (`saveProcessDefinition`) ; aucun écran de paramétrage (R5).
- Droits `recrutement` : appliqués aux commandes des besoins seulement, pas encore aux offres ni aux candidatures.
- La stratégie de voies est enregistrée mais pas encore appliquée. Une offre reste possible sans besoin.
- Suite : R2b, offres unifiées (appels internes et offres externes).

✅ Lot R1 fait, verrou levé.
- `domain/process/` : règles et sévérités, acteurs et décisions, définitions (portes, dépendances, conditions, origine légale), sélection par Dimension, instances figées.
- La mobilité et les circuits de validation consomment ce socle, sans changement de comportement.
- Pas encore branché à un écran ni à un port. Suite : R2 (besoins, offres et candidatures unifiées).

✅ Lot R0 fait, verrou levé.
- Embauche : affectation au poste, contrôles avant toute écriture, terme exigé (ou motif d’un terme incertain) pour un contrat à durée limitée, employé du même employeur renvoyé vers la mobilité, plus de tâches d’intégration en double.
- Offre : changements de statut encadrés ; candidature en double refusée.
- Reste : droits « recrutement » et contrôle de l’acteur (lot R5) ; motif de rejet encore fixe à l’écran.
- Suite proposée : R1, socle Processus extrait de la mobilité.

Étude et architecture cible : `recrutement/ETUDE-SYSTEME.md`. Aucun code écrit. Prochain lot proposé : R0 (défauts de l’embauche). Aucun verrou posé. Poussé à la demande du propriétaire comme documentation seule : build complet vert, `yarn verify` non terminé, `yarn verify:publish` non lancé.

## Relais de session (28/12/2026)

Aucun verrou posé. Réforme Employé / Candidat terminée (dernier état de référence : voir `git log`).

### Ajouté par d’autres sessions (ne pas refaire)
- Carte `ResourceCard` dans `ui-kit` et grille de l’annuaire (`083d6fc8`).
- `ActivityHeatmap` et colonne présence/absences (`f238b674`) ; filtres avancés, profil interactif, liens bilan (`ff8deda9`).
- Mise en page à trois colonnes sur les régions (`a1a5b7a8`) ; gestion du temps (`TEMPS.md`).

### Reste à faire
| Priorité | Sujet |
|---|---|
| 1 | Recette navigateur (clair, sombre, mobile, lecteur d’écran) : jamais faite |
| 2 | Backend (`CONTRAT-API.md`) : droits imposés côté serveur, audit, fichiers, pagination réelle |
| 2 | Droits : les commandes de démonstration ne contrôlent pas les autorisations |
| 3 | Fiche de poste : versions à date d’effet appliquées à la lecture ; pièces jointes limitées à 300 Ko |
| 3 | Libellés de statuts paramétrables ; relances sur délais de validation ; notifications |
| 3 | Filtre de contrat : affiche le code, pas le libellé ; recherche sans type ni statut |
| 3 | Annuler une nouvelle affectation ne ramène pas un solde transféré |
| 3 | Pages de `Structure-org.md` sans écran ; étapes 3 à 7 de `PLAN-REFONTE-UX.md` à réévaluer |
| 3 | Gestion du temps : voir « Pas encore fait » de `TEMPS.md` |

## Vocabulaire Employé / Candidat (demande du propriétaire)

Une personne qui a un contrat est un « Employé », sinon un « Candidat ». Plus de « Personne » ni « Personnel » à l’écran.

- Étape 1 (avant contrat) : faite. Création d’un dossier, recrutement et embauche disent « candidat ».
- Étape 2 (après contrat) : faite. Règle unique : `personCategory` (domain/hr.ts). L’annuaire et les choix de personnes excluent les candidats ; contrats tous finis = « Ancien employé ». Les URL `rh/personnes` et les identifiants du code ne changent pas.
- Cycle de vie : `domain/person-lifecycle.ts` (matricule et date d’embauche au premier contrat, « parti » au dernier). Un candidat ne peut recevoir ni formation, ni compétence, ni certification, ni dossier de relation.
- Démo : un état déjà enregistré est réparé au chargement (`data/demo/upgrade.ts`).
- Faits : « Modifier le dossier » (fiche, onglet Informations) et format du matricule (Réglages).

## Refonte UX (voir `PLAN-REFONTE-UX.md`)

✅ Étapes 1 et 2 faites, verrou levé.
- Page Backoffice supprimée : `/rh/frais`, `/rh/documents`, `/rh/relations` (incidents de travail inclus).
- Accueil en `HeroCarousel` (`@egen/ui-kit`).
- App RH classée « métier » ; instantané du registre régénéré.
- Non testé : rendu navigateur, mobile, lecteur d’écran.

## Reprise de l'Annuaire dans le Personnel

- `/rh/personnes` : cartes, liste, galerie, filtres, vCard/QR, impression, CSV, sur les données RH ; filtres rapides par Dimension occupée.
- Fiche `/rh/personnes/:id/:tab` : en-tête et coordonnées de l'Annuaire ; onglets Parcours, Congés, Compétences, Documents.
- Création d'une personne : `/rh/personnes/gestion`.
- Retirés : boutique/avis/fidélité, adresse de livraison, organigramme et structures de l'Annuaire, messagerie et Teams factices, filtre badge.
- `esm-annuaire-app` supprimée (avec sa section de la page d'accueil du Core).
- Non testé : rendu navigateur, mobile, lecteur d'écran.

## Mobilité et mouvements internes (voir `MOBILITE.md`)

- Domaine autonome et paramétrable : types, circuits, contrôles, dossiers, actes, prise de fonction, retour, permutation.
- Pages `/rh/mobilite` (registre, nouveau, dossier) et `/rh/mobilite/parametrage` ; étapes dans « À traiter ».
- Affectations : quotité hors poste réservé ou responsabilité cumulée ; intérim possible sur un poste occupé ; capacité multiple réellement appliquée.
- Entrées de barre ajoutées pour les trois pages Temps (le test de navigation échouait).
- Ajouté ensuite : appels à candidatures, réorganisation en masse, actes imprimables, fichiers joints, notifications et relances.
- Non testé : rendu navigateur, mobile, lecteur d’écran.

## Fonctionnel (voir `PLAN-FONCTIONNEL.md`)

- Étape 1 faite : libellé « personne — affectation » sur les écrans, « Relation de travail » au lieu d'« Emploi » pour le contrat.
- Étape 2 (congés) : circuits de validation configurables, étapes figées sur chaque demande, réglage sur la page Validations, étendu aux frais, présences et heures supplémentaires, étape en cours affichée. Page Validations : file unique « À traiter » (quatre demandes). Délais par étape : affichés, en rouge si dépassés.
- Étape 3 (partielle) : portée du solde et jours de repos réglables à la création et à la modification d’un type. Report plafonné, attribution des droits sur la page Congés ; corrigé : un solde ne compte plus que les congés de sa période. Périodes chevauchantes refusées, attribution groupée, champs vidés effacés. Acquisition mensuelle au choix par type ; plus de droit gabonais imposé à l’embauche.
- Étape 4 (partielle) : types de contrat paramétrables sur la page Relations de travail ; motifs de départ, catégories de documents et de dossiers aussi ; contrôle du contrat à l’embauche et libellés affichés.
- Étape 5 : modèles de parcours, application manuelle ou automatique (arrivée, mobilité, départ) ; modèles modifiables, responsable par tâche ; tâches dues (14 jours) dans « À traiter ».
- Étape 7 (partielle) : pages « Réglages » et « Parcours ».
- Fiche : onglet Actions (congé, droits, parcours). Navigation : « Mon travail » en tête (voir `NAVIGATION.md`).
- Étape 6 (partielle) : période d’essai réglable par type de contrat, fin suivie sur les relations de travail ; confirmation, prolongation et rupture dans « À traiter » (30 jours avant l’échéance, puis un an en retard avec confirmation seule ; rupture en deux clics).
- Statuts et étapes traduits à l’écran (les codes enregistrés ne changent pas).
- Congés : le solde peut aussi suivre chaque affectation. Droits d’embauche rattachés à la première affectation, choix à l’attribution.
- Portée par affectation : transfert du solde à la mutation, réglable par type.
- Test de montage des 23 écrans RH, sans erreur console (`pages.smoke.test.tsx`).
- Corrigé : plusieurs écrans ne chargeaient qu’une partie des listes (100 demandes de congé sur 105).
- Recherche et pagination sur les soldes, demandes, historique de validation et relations de travail (`shared/use-paged-rows.tsx`), avec filtres par statut, type de congé et contrat.
- Fiche de poste complète (`FICHE-POSTE.md`) et historique de démonstration pluriannuel.
- Fiche de poste : métier et emplois affichés, validation par circuit, règle hors Dimension, date d’effet, pièces jointes.
- Étape 6 : page « Formations », onglet Formations sur la fiche. La succession reste sur les « plans de succession » existants (section en double retirée).
- Formations : catalogue modifiable ; renouvellements (60 jours) signalés dans « À traiter », certifications comprises ; certifications visibles sur la fiche.

## Lot 5 — Performance & talents

Statut : **implémenté**. §8 : évaluation et objectifs rattachés à une
affectation OU un mandat ; compétences et certifications à la personne.

### Fait (lot 5)

- Domaine `domain/performance.ts` : `ReviewCycle` (DRAFT→OPEN→CLOSED),
  `Objective` (cycle + emploi + affectation|mandat, progression 0-100),
  `Evaluation` (DRAFT→SUBMITTED→VALIDATED, note 1-5), `Skill` et
  `Certification` (personne, dates de validité contrôlées).
- Ports : repositories `reviewCycles`, `objectives`, `evaluations`,
  `skills`, `certifications` ; commandes de cycle, objectif, évaluation,
  compétence, certification. Invariants : scope exclusif
  affectation/mandat, cycle OPEN requis pour évaluer, transitions
  contrôlées, auto-validation de l'évaluation tracée.
- Écran `/rh/performance` : cycles, objectifs (progression inline),
  évaluations (notes + transitions), talents (compétences + certifications).
  Navigation : entrée « Performance » ; snapshot registry 99 extensions.

## Lot 6 — Frais, documents, relations

Statut : **implémenté**. §8 : frais à l'emploi, imputés à une affectation
choisie ; documents et dossiers rattachés personne/emploi.

### Fait (lot 6)

- Domaine `domain/admin.ts` : `ExpenseClaim` (DRAFT→SUBMITTED→APPROVED/
  REJECTED→PAID ; soumission exige une affectation de l'emploi et résout
  le valideur comme les congés ; pas d'auto-validation), `HrDocument`
  (personne et/ou emploi, dates), `RelationCase` (OPEN→IN_REVIEW→
  RESOLVED→CLOSED, flag confidentiel).
- Ports : repositories `expenseClaims`, `hrDocuments`, `relationCases` ;
  commandes `createExpenseClaim`, `submitExpenseClaim`,
  `decideExpenseClaim`, `createHrDocument`, `createRelationCase`,
  `transitionRelationCase`.
- Écran `/rh/backoffice` : trois sections (notes de frais avec imputation
  et circuit, documents RH, dossiers relations). Navigation : entrée
  « Frais & documents » ; snapshot registry 100 extensions.

## Lot 7 — Rapports, simulation de réorganisation, paramétrage

Statut : **implémenté avec écarts motivés** (voir ci-dessous).

### Fait (lot 7)

- Domaine : aucune nouvelle entité — agrégation côté client sur les
  repositories existants + `detectAssignmentConflicts`/`occupancyAt`.
- Écran `/rh/rapports` : indicateurs (emplois/personnes actifs, postes
  occupés/total, taux de vacance, congés en attente/approuvés) et
  **simulation de réorganisation** : affectation hypothétique
  (emploi + poste + type + FTE + dates) évaluée sans persistance —
  conflits détectés et occupation résultante affichés.
- Navigation : entrée « Rapports » (groupe Pilotage).

### Écarts motivés du lot 7

- Pas d'import CSV avec prévisualisation : à brancher sur le backend
  réel (port `import` non spécifié dans `CONTRAT-API.md`).
- Pas de personnalisation sans code (champs/formulaires/vues
  enregistrées) : nécessite un service de métadonnées absent du périmètre
  frontend démo.
- Pas de recherche globale transverse : reportée, les listes par domaine
  ont déjà recherche + filtres.
- Pas de page Paramètres dédiée : les catalogues existants
  (types de congé, horaires) sont administrés dans leurs écrans.

### Vérifications (lots 0→7)

- `vitest` : 51 tests verts dans `esm-rh-app` (dates, HR, dimensions,
  congés, temps, recrutement, performance, backoffice, ports démo,
  superuser).
- `yarn verify` : vert sur tout le dépôt (101 tâches ; checks nav/i18n/
  naming + lint + tests + typescript).
- `yarn build:prod` : 32 tâches vertes + precompress.
- `yarn verify:publish` : tarball `@egen/ui-kit` conforme.
- Non testé : rendu navigateur réel (pas de session `yarn start`),
  responsive/mobile, lecteur d'écran.

## Lot 3 — Temps (pointages, présence, horaires)

Statut : **implémenté**. Inspiration HRMS `employee_checkin` /
`shift_assignment` / `shift_type` / `attendance` (hors paie).

### Fait (lot 3)

- Domaine `domain/attendance.ts` : `ShiftType` (heures, tolérance retard/
  départ anticipé), `ShiftAssignment` (affectation d'horaire datée sur un
  emploi), `Checkin` (IN/OUT horodaté), `computeAttendanceAt` /
  `attendanceSummaryAt` (présence du jour et du mois : minutes travaillées,
  retards, départs anticipés, jours pointés/absents).
- Ports : repositories `shiftTypes`, `shiftAssignments`, `checkins`,
  `attendances` ; commandes `createShiftType`, `updateShiftType`,
  `assignShift`, `endShiftAssignment`, `checkIn`, `checkOut`.
- Démo : graine (types d'horaire, affectations datées, pointages) +
  commandes avec invariants (pas de chevauchement d'assignation, pointage
  apparié IN→OUT).
- Écran `/rh/temps` : pointages du jour, présence du mois, horaires et
  affectations, **demandes de pointage** (validation/correction avec
  motif, valideur résolu comme les congés, pas d'auto-validation).
  Navigation : entrée « Temps » ; snapshot registry 97
  extensions. Tests domaine + commandes + demandes verts.

### Complément lot 3 — validation des pointages

- Domaine : `AttendanceRequest` (VALIDATION/CORRECTION, PENDING→
  APPROVED/REJECTED/CANCELLED, valideur + chaîne de supervision tracés).
- Ports : repository `attendanceRequests` ; commandes `requestAttendance`
  (bloque si aucun valideur, doublon PENDING refusé, motif obligatoire
  pour correction) et `decideAttendanceRequest` (valideur désigné, pas
  d'auto-validation).

## Lot 4 — Recrutement & parcours

Statut : **implémenté**. Inspiration HRMS `job_opening` / `job_applicant` /
`employee_onboarding` (hors paie).

### Fait (lot 4)

- Domaine `domain/recruitment.ts` : `JobOpening` (offre datée sur une
  Dimension, quota de postes), `JobApplication` (étapes APPLIED → SCREENING
  → INTERVIEW → OFFER → HIRED, REJECTED/WITHDRAWN ; entretiens notés),
  `JourneyTask` (ONBOARDING/MOBILITY/OFFBOARDING par emploi) ; transitions
  d'étapes contrôlées (`canAdvanceStage`/`assertStageTransition`).
- Ports : repositories `openings`, `applications`, `journeyTasks` ;
  commandes `createOpening`, `updateOpening`, `createApplication`,
  `advanceApplication`, `addInterview`, `hireApplication`
  (crée Person + Employment rattaché à l'employeur légal choisi, passe
  l'offre en FILLED au quota), `createJourneyTask`, `updateJourneyTask`.
- Démo : graine (2 offres, 2 candidatures, tâches de parcours d'Ali) ;
  `hireApplication` exige l'étape OFFER, l'offre ouverte, un employeur légal
  valide à la date de début.
- Écran `/rh/recrutement` : offres (création, statut), candidatures
  (avancement d'étape, ajout d'entretien, rejet, embauche via dialogue
  employeur légal/contrat/dates), tâches de parcours (création, DONE).
  Navigation : entrée « Recrutement » ; snapshot registry 98 extensions.
  Tests : flux complet candidature → embauche + parcours (12 tests démo).

## Lot 1 — Organisation, Personnes, Emplois, Métiers, Postes, Affectations, Mandats, vue à date

Statut : **lots 1 et 2 implémentés, non poussés**. Décision : l'utilisateur connecté est
traité comme superutilisateur (tous droits/rôles) pour tester toutes les
fonctionnalités — `SUPERUSER_MODE` dans `src/data/demo/access.ts`, à retirer avant
la mise en production. Les fonctionnalités des doctypes HRMS (`egen-hrms-rh`)
sont reprises une à une, avec modularité et contrats entre domaines.

### Fait (lot 1)

- Domaine : `buildPersonTimeline` (frise 360°), helpers dates.
- Ports : commandes `createPerson`, `updatePerson`, `createEmployment`,
  `endEmployment`, `createJob`, `updateJob`, `createPosition`, `closePosition`,
  `updateAssignment` ; filtres `status`/`at`/`active` sur les repositories.
- Démo : invariants complètes (employeur légal, anti-cycle supervision,
  code unique, FTE, primaire unique, chevauchement poste).
- Écrans : `/rh/emplois` (contrats, filtre statut + vue à date), `/rh/metiers`
  (catalogue + création + activation), `/rh/postes/:id` (fiche : chemin
  hiérarchique, supervision, occupants à date, affectations, clôtures),
  `/rh/personnes/:id` (frise, vue à date, historique, création emploi/mandat,
  fin de contrat), `/rh/personnes` (création), `/rh/organisation` (vue à date +
  fiche dimension), `/rh/postes` (vue à date + liens fiches). Chaînes i18n
  corrigées (plus de texte en dur).
- Navigation : entrées topbar Emplois et Métiers ; snapshot registry régénéré
  (93 extensions).

### Fait (lot 2 — Congés, Validations, Mon équipe)

- Domaine `domain/leave.ts` : `LeaveType`, `LeaveAllocation`, `LeaveRequest`,
  `Holiday` ; `countLeaveDays` (hors week-ends et fériés, demi-journée),
  `leaveBalancesAt` (alloué − pris − en attente), `checkLeaveRequest`
  (dates, type actif, délai, durée max, solde, chevauchement),
  `resolveLeaveApprover` (supervision → remontée de poste vacant → mandat
  `responsible` dans la Dimension et ses ancêtres ; jamais le demandeur ;
  blocage explicite sinon), `assertCanDecide` (pas d'auto-validation).
- Domaine `domain/team.ts` : `teamMembersAt` (postes rapportant à mes postes
  + `managerEmploymentId`).
- Ports : repositories `leaveTypes`, `leaveAllocations`, `leaveRequests`,
  `holidays` ; commandes `requestLeave`, `validateRequest`,
  `cancelLeaveRequest`, `createLeaveType`, `updateLeaveType`, `allocateLeave`.
- Démo : graine enrichie (3 types de congé, allocations 2025, 8 fériés,
  une demande en attente, mandat `responsible` SRV-PERS pour Mme N.) ;
  `createDemoCommands(store, access)` résout le valideur depuis le sujet.
- Écrans : `/rh/conges` (soldes, demandes avec filtres et actions,
  types de congé), `/rh/validations` (boîte en attente + historique,
  décision avec commentaire), `/rh/equipe` (membres par supervision),
  Mon espace enrichi (soldes, demandes, dialogue de demande) ; dialogue
  partagé `LeaveRequestDialog`. Navigation : Congés, Mon équipe,
  Validations + snapshot registry régénéré (96 extensions).

### Tests

- `vitest` : 37 tests verts (dates, HR, dimensions, leave, team, ports démo,
  commandes, frise, superuser).
- `yarn verify` : vert sur tout le dépôt (checks nav/i18n/naming + lint +
  tests + typescript, 101 tâches).
- `yarn build:prod` et `verify:publish` : à confirmer sur cette itération.

### Non testé / limites

- Pas de rendu navigateur vérifié.
- Congés : pas de politiques de congé, d'avenants, ni calendrier dédié ;
  soldes calculés côté client sur la graine.
- Validations : uniquement les congés (pas de lot, délégation, autres flux).
- Équipe : uniquement supervision + `managerEmploymentId` (pas de présence).
- Organigramme de supervision non dédié ; pas d'avenants ni période d'essai
  (lot 1).

### Prochain lot

Lot 3 : Temps (pointages, feuilles de temps, plannings) — en s'inspirant des
doctypes HRMS `attendance`/`shift_assignment`/`employee_checkin`, hors paie.

## Lot 0 — socle, ports, Dimension, navigation

Statut : **lot 0 terminé et poussé** (vérifications dépôt vertes : `yarn verify`,
`yarn build:prod`, `yarn verify:publish`).

### Fait

- Paquet `packages/apps/esm-rh-app` (`@egen/esm-rh-app`, privé) créé sur le modèle des
  apps Core : `package.json`, `tsconfig`, `rspack.config.js`, `vitest.config.ts`,
  `src/index.ts`, `src/routes.json`, `translations/{fr,en}.json`.
- Architecture `src/domain` (TS pur), `src/data/ports`, `src/data/demo`, `src/data/http`
  (réservé, `UNAVAILABLE`), `src/features/*`, `src/shared/*`.
- Domaine : `Person`, `Employment`, `Job`, `Position`, `Assignment`, `Mandate`,
  dates `DateOnly`, erreurs typées, occupation vacant/occupé/interim, conflits
  (primaire unique, FTE, chevauchements), access policy par rôle.
- Démonstration locale figée : store `localStorage` avec réinitialisation, latence
  configurable, `dataSource: 'demo' | 'http'`, `defaultRole`, sélecteur de rôle
  visible seulement en `spaEnv === 'development'`.
- Snapshot Dimension annexe A dans `src/data/demo/dimensions.snapshot.json` +
  `DimensionRepository` (snapshot, templates, dimensions, ancêtres/enfants/chemin,
  arbre à date, `canAssignAt`). Validation à l'import : unicité, références,
  parents autorisés, dates, parent unique à une date, cycles, employeur légal.
- Navigation : page `rh`, rail global `rh` via `SectionNavPanel`, entrées topbar
  (Accueil, Ma situation, Organisation, Personnes, Postes). Routes :
  `/rh`, `/rh/moi`, `/rh/organisation`, `/rh/personnes`, `/rh/personnes/:id`,
  `/rh/postes`.
- Écrans lot 0 : accueil (indicateurs/raccourcis), mon espace (emplois, affectations,
  mandats), organisation (arbre Dimension à date), personnes (liste + dossier),
  postes (occupation/vacance à date).
- Commandes métier lot 0 : `assignPosition`, `closeAssignment`, `createMandate`,
  `endMandate` avec invariants ; `requestLeave`/`validateRequest` en coquille
  `UNAVAILABLE` pour les lots suivants.
- `docs/rh/CONTRAT-API.md` rédigé ; inventaire fonctionnel dans
  `docs/rh/INVENTAIRE-FONCTIONNEL.md`.
- Entrée externe HRMS retirée de `external-apps.docker.json` et
  `external-apps copy.json` (`external-apps.json` ne la contenait pas).
  `EGEN_CORE_REDIRECT=false` reste à appliquer côté HRMS (hors dépôt).

### Tests

- `yarn workspace @egen/esm-rh-app test` : 21 tests verts (dates, règles HR,
  snapshot Dimension, ports démo, commandes, accès).
- `yarn verify` : 101 tâches vertes (lint, typescript, tests, traductions,
  navigation, registry).
- `yarn build:prod` : 32 tâches vertes + precompress.
- `yarn verify:publish` : tarball `@egen/ui-kit` conforme.
- `node --test tools/*.test.mjs` : 124 tests verts (snapshot registry régénéré :
  29 apps / 19 pages / 91 extensions).

### Non testé / limites connues

- Pas encore de rendu navigateur vérifié (pas de `yarn start` lancé dans cette session).
- `requestLeave`/`validateRequest` ne sont pas implémentées (lot 2).
- Les écrans Postes/Organisation n'ont pas de vue à date dédiée (lot 1).
- La supervision `reportsToPositionId` est stockée mais pas encore exploitée par un
  écran ni un validateur (lot 1/2).

### Prochain lot

Lot 1 : Organisation, Personnes, Emplois, Métiers, Postes, Affectations, Mandats,
vue à date — objectif : scénario annexe B vert (Mme N., DEP-MATH avant/après
2025-09-01, SOLV-ANCIEN refusé après 2026-08-31, ORG-CIV).

---

## Passe de correction post-audit (deep-research-report + ajustement.md)

Corrections issues de l'audit de conformité et de `docs/rh/ajustement.md` :

- **Journal d'audit** (`domain/policies.ts`, `AuditEvent`) : tracé « qui/quoi/quand »
  sur les actions sensibles (personnes, emplois, affectations, avenants, incidents,
  succession, liens fonction, embauche) ; visible dans Rapports → Journal d'audit.
- **Avenants de contrat** (`EmploymentAmendment`) : champ, ancienne/nouvelle valeur,
  motif, date d'effet ; appliqués au contrat ; gérés sur la fiche personne.
- **Règles gabonaises paramétrées** (`GABON_LABOR_RULES`) : CDD ≤ 24 mois contrôlé à
  la création d'emploi, échéance déclaration AT CNSS à J+2.
- **Onboarding automatique** : 4 tâches ONBOARDING générées à l'embauche.
- **Accidents du travail** (`WorkIncident`) : déclaration, suivi de statut,
  déclaration CNSS datée ; écran Backoffice → Santé & sécurité.
- **Succession** (`SuccessionPlan`) : successeur, préparation 1-5, statut ; fiche poste.
- **Équité H/F** : champ `gender` sur Person (formulaire + fiche), indicateur dans Rapports.
- **Rapports** : ETP, turnover, absentéisme, répartition H/F, journal d'audit.
- **Matrice des rôles réactivée** : `SUPERUSER_MODE = false` ; rôles employee /
  manager / hr-manager / hr-responsible / recruiter / trainer / auditor
  (auditeur = lecture seule). Rôle de repli `hr-responsible`.
- **Référentiel professionnel (ajustement.md)** : nouvelle entité `JobFunction`
  (emploi/fonction), liens N:N `JobEmployment` (métier↔emploi) et
  `PositionEmployment` (poste↔emploi, caractère principal unique actif), et
  `Assignment.functionId` = emploi réellement exercé — obligatoire quand le poste
  a plusieurs emplois associés, validé contre les liens du poste.
  `Position.jobId` reste le métier de rattachement principal (compatibilité).

### Tests

- `src/data/demo/demo.test.ts` : 23 tests verts (accès par rôles, liens
  fonction, emploi exercé, avenant, AT/CNSS, succession, CDD 24 mois,
  onboarding auto + audit).

---

## Deuxième passe de durcissement (écarts restants de l'audit)

Suite au bilan de conformité complet, les écarts corrigeables côté frontend :

- **Audit trail étendu** : toutes les commandes mutantes sont désormais
  journalisées (métiers, postes, affectations, mandats, congés, horaires,
  pointages, HS, recrutement, parcours, performance, compétences, frais,
  documents, dossiers relations) — plus seulement les « actions sensibles ».
- **Dossiers confidentiels cloisonnés** : `relationCases` ne retourne les
  dossiers `confidential` qu'aux rôles `hr-manager`/`hr-responsible`
  (`NOT_FOUND` sinon, y compris pour `auditor`).
- **Heures supplémentaires** (`OvertimeRequest`, `domain/attendance.ts`) :
  demande en minutes + période DAY/NIGHT/WEEKEND, taux figé à la création
  (+25 % jour, +50 % nuit 21h–6h et week-end via `GABON_LABOR_RULES`),
  valideur résolu comme les congés, pas d'auto-validation, un seul PENDING
  par jour. Écran Temps → section « Heures supplémentaires ».
- **Droits légaux injectés** : catalogue porté à 16 fériés 2025 ; congé
  maternité borné à 14 semaines (70 j ouvrés) ; allocation CP automatique de
  24 j à la création d'emploi (`accrualDaysPerMonth` = 2 j/mois, configurable
  par type de congé).
- **Offboarding enrichi** : `endEmployment` exige le motif
  (`DepartureReason` : démission, licenciement, retraite, fin CDD, rupture
  conventionnelle, autre) + fin de préavis ; génère automatiquement 5 tâches
  OFFBOARDING (entretien de sortie, attestation, passation, matériel/accès,
  solde de tout compte) ; un licenciement ouvre un dossier disciplinaire
  confidentiel (procédure contradictoire).
- **Performance — circuit complet** : `EvaluationStatus` =
  DRAFT→SELF_REVIEW→SUBMITTED→VALIDATED→APPROVED ; `submitSelfEvaluation`
  (auto-évaluation réservée à l'emploi évalué ou au RH habilité) ; SUBMITTED
  exige la note du manager ; VALIDATED = DRH, APPROVED = direction.
- **Rapports** : indicateurs santé-sécurité (incidents, AT à déclarer CNSS
  avec alerte de retard J+2), délai moyen de recrutement, heures
  supplémentaires approuvées ventilées par taux, export CSV de l'effectif.
- **Gouvernance congés** : `LeaveType.accrualDaysPerMonth` (acquisition
  légale paramétrable) et `approvalSlaDays` (SLA de décision — badge
  « SLA dépassé » sur les demandes en retard dans Congés).

### Tests

- `src/data/demo/demo.test.ts` : 29 tests verts (ajout : HS + valideur,
  auto-évaluation interdite à autrui, cloisonnement confidentiel par rôle,
  acquisition CP légale, motif de départ + offboarding auto, dossier
  disciplinaire licenciement).

## Gestion du temps (`TEMPS.md`)

- Remplace les « types d'horaire » et « affectations d'horaire » par le moteur `domain/temps` ; page Temps : pointages, demandes, Couverture, Compteurs. Planning déplacé en page propre sous le sous-groupe « Calendrier » (`/rh/temps/planning`) ; Configuration et Règles déplacées en pages propres sous « Paramétrage » (`/rh/temps/configuration`, `/rh/temps/regles`).
- Données de démonstration reconstruites (état local `v6`) : fériés 2025 à 2027, plus de « Dimanche » déclaré férié, rotation continue à quatre équipes.
- Corrigé : un pointage de sortie après minuit se rattache à la veille.
- Non testé : rendu navigateur, mobile, lecteur d'écran. Reste à faire : voir `TEMPS.md`.

