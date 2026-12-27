import { describe, expect, it } from 'vitest';
import { createDemoRhPorts } from './index';
import { DEMO_EMPLOYMENT_ALI, DEMO_EMPLOYMENT_MME_N, DEMO_PERSON_MME_N, demoDimensionId } from './seed';
import { RhApiError } from '../../domain/errors';
import { todayDateOnly } from '../../domain/dates';

function createPorts(role: 'employee' | 'hr-manager' = 'hr-manager') {
  return createDemoRhPorts({ persist: false, latencyMs: 0, defaultRole: role });
}

describe('data/demo', () => {
  it('expose les portefeuilles RH derrière les ports', async () => {
    const ports = createPorts();
    const persons = await ports.repositories.persons.list({ pageSize: 10 });
    expect(persons.total).toBe(34);
    const person = await ports.repositories.persons.get(DEMO_PERSON_MME_N);
    expect(person.firstName).toBe('Nadia');

    const employments = await ports.repositories.employments.listByPerson(DEMO_PERSON_MME_N);
    expect(employments).toHaveLength(1);

    const mandates = await ports.repositories.mandates.listByEmployment(DEMO_EMPLOYMENT_MME_N);
    expect(mandates.map((mandate) => mandate.dimensionId)).toContain(demoDimensionId('COM-SCI'));
  });

  it('garantit la cohérence Poste ↔ Dimension ↔ Emploi ↔ Offre', async () => {
    const ports = createPorts();
    const [positions, snapshot, links, functions, jobs, openings] = await Promise.all([
      ports.repositories.positions.list({ pageSize: 100 }),
      ports.repositories.dimensions.snapshot(),
      ports.repositories.positionEmployments.list({ pageSize: 500 }),
      ports.repositories.jobFunctions.list({ pageSize: 500 }),
      ports.repositories.jobs.list({ pageSize: 500 }),
      ports.repositories.openings.list({ pageSize: 100 }),
    ]);
    const dimensionIds = new Set(snapshot.dimensions.map((d) => d.id));
    const jobIds = new Set(jobs.items.map((job) => job.id));
    const functionIds = new Set(functions.items.map((fn) => fn.id));

    for (const position of positions.items) {
      // Tout poste est rattaché à une Dimension existante et à un Métier existant.
      expect(dimensionIds.has(position.dimensionId), `dimension de ${position.code}`).toBe(true);
      expect(jobIds.has(position.jobId), `métier de ${position.code}`).toBe(true);
      // Tout poste a au moins un emploi associé actif, dont un principal.
      const own = links.items.filter((link) => link.positionId === position.id && link.validTo === null);
      expect(
        own.some((link) => link.primary),
        `emploi principal de ${position.code}`,
      ).toBe(true);
      for (const link of own) {
        expect(functionIds.has(link.functionId), `fonction de ${position.code}`).toBe(true);
      }
    }

    // Toute offre cible un poste existant.
    for (const opening of openings.items) {
      expect(
        positions.items.some((position) => position.id === opening.positionId),
        `poste de l’offre ${opening.code}`,
      ).toBe(true);
    }
  });

  it('déduit la situation de Mme N. aux dates clés', async () => {
    const ports = createPorts();
    const atMarch = await ports.repositories.assignments.listByEmployment(DEMO_EMPLOYMENT_MME_N, '2025-03-01');
    expect(atMarch).toHaveLength(3);
    expect(atMarch.map((assignment) => assignment.kind).sort()).toEqual(['interim', 'primary', 'secondary']);

    const atToday = await ports.repositories.assignments.listByEmployment(DEMO_EMPLOYMENT_MME_N, todayDateOnly());
    expect(atToday).toHaveLength(2);

    const filGl = await ports.repositories.positions.get('position-enseignant-fil-gl');
    const marchOccupancy = await ports.repositories.positions.occupancy(filGl.id, '2025-03-01');
    expect(marchOccupancy.vacant).toBe(false);
    expect(marchOccupancy.interimOccupants[0]?.person.id).toBe(DEMO_PERSON_MME_N);
    const todayOccupancy = await ports.repositories.positions.occupancy(filGl.id, todayDateOnly());
    expect(todayOccupancy.vacant).toBe(true);
  });

  it('lit l’arbre Dimension et les parents historiques', async () => {
    const ports = createPorts();
    const depMath = await ports.repositories.dimensions.getDimension(demoDimensionId('DEP-MATH'));
    const parentMarch = await ports.repositories.dimensions.children(depMath.id, '2025-03-01');
    void parentMarch;
    const path = await ports.repositories.dimensions.path(depMath.id, '2025-03-01');
    expect(path.map((dimension) => dimension.code)).toEqual(['UNIV', 'FAC-DROIT', 'DEP-MATH']);
    const pathAfter = await ports.repositories.dimensions.path(depMath.id, '2025-09-01');
    expect(pathAfter.map((dimension) => dimension.code)).toEqual(['UNIV', 'FAC-SCI', 'DEP-MATH']);
  });

  it('refuse l’affectation à SRV-ANCIEN après clôture et accepte ORG-CIV', async () => {
    const ports = createPorts();
    await expect(
      ports.repositories.dimensions.canAssignAt(demoDimensionId('SRV-ANCIEN'), '2026-09-01'),
    ).resolves.toEqual({ allowed: false, reason: 'NOT_EFFECTIVE' });
    await expect(ports.repositories.dimensions.canAssignAt(demoDimensionId('ORG-CIV'), '2026-09-01')).resolves.toEqual({
      allowed: true,
      reason: undefined,
    });
  });

  it('applique la matrice des rôles : employé restreint, auditeur en lecture seule', async () => {
    const employeePorts = createPorts('employee');
    expect(employeePorts.access.can('view', 'persons')).toBe(false);
    expect(employeePorts.access.can('view', 'person', { personId: DEMO_PERSON_MME_N })).toBe(true);
    expect(employeePorts.access.can('view', 'person', { personId: 'person-other' })).toBe(false);
    expect(employeePorts.access.can('administer', 'parametres')).toBe(false);

    employeePorts.access.setRole('auditor');
    expect(employeePorts.access.can('view', 'persons')).toBe(true);
    expect(employeePorts.access.can('update', 'persons')).toBe(false);
    expect(employeePorts.access.role()).toBe('auditor');

    const managerPorts = createPorts('hr-manager');
    expect(managerPorts.access.can('view', 'persons')).toBe(true);
    expect(managerPorts.access.can('update', 'persons')).toBe(true);
  });

  it('valide les commandes sans contourner les invariants', async () => {
    const ports = createPorts();

    const assignment = await ports.commands.assignPosition({
      employmentId: DEMO_EMPLOYMENT_MME_N,
      positionId: 'position-agent-personnel-3',
      kind: 'secondary',
      functionId: 'fn-administration',
      startDate: '2026-01-01',
      fte: 0.2,
    });
    expect(assignment.kind).toBe('secondary');

    await expect(
      ports.commands.assignPosition({
        employmentId: DEMO_EMPLOYMENT_MME_N,
        positionId: 'position-doyen-sciences',
        kind: 'primary',
        startDate: '2026-01-01',
        fte: 0.1,
      }),
    ).rejects.toBeInstanceOf(RhApiError);

    await expect(
      ports.commands.createMandate({
        employmentId: DEMO_EMPLOYMENT_MME_N,
        dimensionId: demoDimensionId('SRV-ANCIEN'),
        type: 'member',
        startDate: '2026-09-01',
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION' });
  });

  it('exige une relation de travail en vigueur et marque les affectations futures PLANNED', async () => {
    const ports = createPorts();

    // Relation de travail pas en vigueur à la date de début → refusé.
    await expect(
      ports.commands.assignPosition({
        employmentId: DEMO_EMPLOYMENT_MME_N,
        positionId: 'position-dir-rh',
        kind: 'secondary',
        startDate: '2020-01-01',
        fte: 0.1,
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION' });

    // Affectation à date future → statut PLANNED.
    const future = await ports.commands.assignPosition({
      employmentId: DEMO_EMPLOYMENT_MME_N,
      positionId: 'position-enseignant-fil-gl',
      kind: 'secondary',
      startDate: '2099-01-01',
      fte: 0.1,
    });
    expect(future.status).toBe('PLANNED');
  });

  it('gère le cycle de vie d’un emploi et d’un poste', async () => {
    const ports = createPorts();

    const person = await ports.commands.createPerson({ firstName: 'Test', lastName: 'Personne' });
    const univ = demoDimensionId('UNIV');
    const depInfo = demoDimensionId('DEP-INFO');

    const employment = await ports.commands.createEmployment({
      personId: person.id,
      legalEmployerDimensionId: univ,
      contractType: 'CDD',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      weeklyHours: 35,
    });
    expect(employment.status).toBe('ACTIVE');

    // Un employeur légal doit être une dimension habilitée.
    await expect(
      ports.commands.createEmployment({
        personId: person.id,
        legalEmployerDimensionId: depInfo,
        contractType: 'CDI',
        startDate: '2026-01-01',
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION' });

    const job = await ports.commands.createJob({ code: 'TEST-JOB', name: 'Métier test' });
    const position = await ports.commands.createPosition({
      code: 'POSTE-TEST',
      title: 'Poste test',
      jobId: job.id,
      dimensionId: depInfo,
      validFrom: '2026-01-01',
    });
    expect(position.status).toBe('ACTIVE');

    // Supervision : un poste peut déclarer un superviseur existant.
    await expect(
      ports.commands.createPosition({
        code: 'POSTE-TEST-2',
        title: 'Poste test 2',
        jobId: job.id,
        dimensionId: depInfo,
        reportsToPositionId: position.id,
        validFrom: '2026-01-01',
      }),
    ).resolves.toMatchObject({ reportsToPositionId: position.id });
    await expect(
      ports.commands.createPosition({
        code: 'POSTE-TEST-3',
        title: 'Poste test 3',
        jobId: job.id,
        dimensionId: depInfo,
        reportsToPositionId: 'position-inconnu',
        validFrom: '2026-01-01',
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(
      ports.commands.closePosition({ positionId: position.id, validTo: '2026-06-30' }),
    ).resolves.toMatchObject({ status: 'CLOSED' });

    // updateAssignment : avenant FTE puis clôture.
    const assignment = await ports.commands.assignPosition({
      employmentId: employment.id,
      positionId: 'position-enseignant-fil-gl',
      kind: 'primary',
      startDate: '2026-02-01',
      fte: 0.5,
    });
    const updated = await ports.commands.updateAssignment({ assignmentId: assignment.id, fte: 0.8 });
    expect(updated.fte).toBe(0.8);
    await expect(ports.commands.updateAssignment({ assignmentId: assignment.id, fte: 1.5 })).rejects.toMatchObject({
      code: 'VALIDATION',
    });

    const ended = await ports.commands.endEmployment({
      employmentId: employment.id,
      endDate: '2026-11-30',
      reason: 'END_OF_CONTRACT',
    });
    expect(ended.status).toBe('TERMINATED');
    expect(ended.endDate).toBe('2026-11-30');
    expect(ended.departureReason).toBe('END_OF_CONTRACT');
    // Le départ déclenche automatiquement le parcours OFFBOARDING.
    const tasks = await ports.repositories.journeyTasks.list({ employmentId: employment.id });
    expect(tasks.items.filter((task) => task.kind === 'OFFBOARDING').length).toBeGreaterThanOrEqual(4);
  });
});

describe('data/demo — congés', () => {
  it('expose les types, allocations, demandes et fériés', async () => {
    const ports = createPorts();
    const types = await ports.repositories.leaveTypes.list({ pageSize: 10 });
    expect(types.items.map((item) => item.code)).toContain('CP');
    const requests = await ports.repositories.leaveRequests.list({ pageSize: 10 });
    expect(requests.total).toBeGreaterThan(6);
    expect(requests.items[0]?.status).toBe('PENDING');
    const holidays = await ports.repositories.holidays.listBetween('2025-01-01', '2025-12-31');
    expect(holidays.length).toBeGreaterThan(0);
  });

  it('suit un circuit à deux étapes avant d’approuver', async () => {
    const ports = createPorts();
    // Ali Benali (gestionnaire RH) : son poste GEST-RH est vacant au-dessus
    // (DIR-RH inoccupé) → repli sur le mandat responsible de SRV-PERS : Mme N.
    await ports.commands.createApprovalCircuit({
      name: 'Deux étapes',
      leaveTypeId: null,
      steps: [
        { label: 'N+1', approver: 'hierarchy' },
        { label: 'RH', approver: 'specific', employmentId: DEMO_EMPLOYMENT_MME_N },
      ],
    });
    const request = await ports.commands.requestLeave({
      employmentId: DEMO_EMPLOYMENT_ALI,
      leaveTypeId: 'leave-type-conges-payes',
      fromDate: '2030-06-03',
      toDate: '2030-06-05',
    });
    // Étape 1 « hierarchy » : le supérieur hiérarchique d'Ali est l'occupant
    // du poste DIR-RH (Paul Ekoué) ; étape 2 : Mme N. (validateur spécifique).
    const first = await ports.commands.validateRequest({
      requestId: request.id,
      decision: 'approve',
      actorEmploymentId: 'employment-paul-ekoue',
    });
    expect(first.status).toBe('PENDING');
    const last = await ports.commands.validateRequest({
      requestId: request.id,
      decision: 'approve',
      actorEmploymentId: DEMO_EMPLOYMENT_MME_N,
    });
    expect(last.status).toBe('APPROVED');
  });

  it('crée une demande avec le bon valideur et la fait valider', async () => {
    const ports = createPorts();
    // Ali Benali (gestionnaire RH) : son supérieur hiérarchique est l'occupant
    // du poste DIR-RH au-dessus de GEST-RH : Paul Ekoué.
    const request = await ports.commands.requestLeave({
      employmentId: DEMO_EMPLOYMENT_ALI,
      leaveTypeId: 'leave-type-conges-payes',
      fromDate: '2030-03-04',
      toDate: '2030-03-08',
      reason: 'Congé_test',
    });
    expect(request.status).toBe('PENDING');
    expect(request.approverEmploymentId).toBe('employment-paul-ekoue');
    expect(request.totalDays).toBeGreaterThan(0);

    const pending = await ports.repositories.leaveRequests.listPendingForApprover('employment-paul-ekoue');
    expect(pending.map((item) => item.id)).toContain(request.id);

    const decided = await ports.commands.validateRequest({
      requestId: request.id,
      decision: 'approve',
      comment: 'OK',
      actorEmploymentId: 'employment-paul-ekoue',
    });
    expect(decided.status).toBe('APPROVED');

    // Auto-validation interdite : la demande d'Ali ne peut pas être décidée par Ali.
    const other = await ports.commands.requestLeave({
      employmentId: DEMO_EMPLOYMENT_ALI,
      leaveTypeId: 'leave-type-conges-payes',
      fromDate: '2030-04-01',
      toDate: '2030-04-05',
    });
    await expect(
      ports.commands.validateRequest({
        requestId: other.id,
        decision: 'approve',
        actorEmploymentId: DEMO_EMPLOYMENT_ALI,
      }),
    ).rejects.toMatchObject({ code: 'CONFLICT' });

    // Chevauchement refusé.
    await expect(
      ports.commands.requestLeave({
        employmentId: DEMO_EMPLOYMENT_ALI,
        leaveTypeId: 'leave-type-conges-payes',
        fromDate: '2030-03-05',
        toDate: '2030-03-07',
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION' });
  });

  it('annule une demande en attente', async () => {
    const ports = createPorts();
    const request = await ports.commands.requestLeave({
      employmentId: DEMO_EMPLOYMENT_MME_N,
      leaveTypeId: 'leave-type-conges-payes',
      fromDate: '2030-05-06',
      toDate: '2030-05-10',
    });
    const cancelled = await ports.commands.cancelLeaveRequest({ requestId: request.id });
    expect(cancelled.status).toBe('CANCELLED');
  });
});

describe('recrutement et parcours (lot 4)', () => {
  it('fait avancer une candidature jusqu’à l’embauche', async () => {
    const ports = createPorts();
    const openings = await ports.repositories.openings.list({ pageSize: 10 });
    expect(openings.items.length).toBeGreaterThan(0);
    const opening = openings.items[0];

    const application = await ports.commands.createApplication({
      openingId: opening.id,
      firstName: 'Test',
      lastName: 'Candidat',
      email: 'test@example.invalid',
    });
    expect(application.stage).toBe('APPLIED');

    // Saut d'étape interdit : APPLIED → OFFER refusé.
    await expect(
      ports.commands.advanceApplication({ applicationId: application.id, stage: 'OFFER' }),
    ).rejects.toMatchObject({ code: 'VALIDATION' });

    await ports.commands.advanceApplication({ applicationId: application.id, stage: 'SCREENING' });
    // L'entretien planifié fait passer automatiquement à INTERVIEW.
    const interviewed = await ports.commands.addInterview({
      applicationId: application.id,
      at: '2030-06-01T10:00',
      kind: 'technique',
      rating: 5,
    });
    expect(interviewed.stage).toBe('INTERVIEW');
    await ports.commands.advanceApplication({ applicationId: application.id, stage: 'OFFER' });

    // Embauche : crée personne + emploi, clôt l'offre si le quota est atteint.
    const { person, employment } = await ports.commands.hireApplication({
      applicationId: application.id,
      legalEmployerDimensionId: demoDimensionId('UNIV'),
      contractType: 'CDI',
      startDate: '2030-07-01',
    });
    expect(person.firstName).toBe('Test');
    expect(employment.personId).toBe(person.id);
    expect(employment.legalEmployerDimensionId).toBe(demoDimensionId('UNIV'));

    const refreshed = await ports.repositories.applications.get(application.id);
    expect(refreshed.stage).toBe('HIRED');
  });

  it('gère les tâches de parcours par emploi', async () => {
    const ports = createPorts();
    const tasks = await ports.repositories.journeyTasks.listByEmployment(DEMO_EMPLOYMENT_ALI);
    expect(tasks.length).toBeGreaterThan(0);

    const created = await ports.commands.createJourneyTask({
      employmentId: DEMO_EMPLOYMENT_ALI,
      kind: 'OFFBOARDING',
      title: 'Remise du matériel',
      dueDate: '2031-01-15',
    });
    expect(created.status).toBe('TODO');

    const done = await ports.commands.updateJourneyTask({ taskId: created.id, status: 'DONE' });
    expect(done.status).toBe('DONE');
  });
});

describe('demandes de pointage (lot 3)', () => {
  it('crée une demande de correction et la fait décider par le valideur', async () => {
    const ports = createPorts();
    const request = await ports.commands.requestAttendance({
      employmentId: DEMO_EMPLOYMENT_ALI,
      date: '2025-05-06',
      kind: 'CORRECTION',
      note: 'Pointage oublié',
    });
    expect(request.status).toBe('PENDING');
    expect(request.approverEmploymentId).toBeTruthy();

    // Le demandeur ne peut pas se valider lui-même.
    await expect(
      ports.commands.decideAttendanceRequest({
        requestId: request.id,
        decision: 'approve',
        actorEmploymentId: DEMO_EMPLOYMENT_ALI,
      }),
    ).rejects.toMatchObject({ code: 'CONFLICT' });

    const decided = await ports.commands.decideAttendanceRequest({
      requestId: request.id,
      decision: 'approve',
      actorEmploymentId: request.approverEmploymentId!,
      comment: 'Vu',
    });
    expect(decided.status).toBe('APPROVED');
    expect(decided.decidedByEmploymentId).toBe(request.approverEmploymentId);
  });

  it('exige un motif pour une correction et bloque les doublons', async () => {
    const ports = createPorts();
    await expect(
      ports.commands.requestAttendance({
        employmentId: DEMO_EMPLOYMENT_ALI,
        date: '2025-05-07',
        kind: 'CORRECTION',
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION' });

    await ports.commands.requestAttendance({
      employmentId: DEMO_EMPLOYMENT_ALI,
      date: '2025-05-08',
      kind: 'VALIDATION',
    });
    await expect(
      ports.commands.requestAttendance({
        employmentId: DEMO_EMPLOYMENT_ALI,
        date: '2025-05-08',
        kind: 'VALIDATION',
      }),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
  });
});

describe('performance, talents, backoffice (lots 5-6)', () => {
  it('gère un cycle, un objectif et une évaluation', async () => {
    const ports = createPorts();
    const cycle = await ports.commands.createReviewCycle({
      code: 'CYC-TEST',
      name: 'Cycle test',
      startDate: '2030-01-01',
      endDate: '2030-12-31',
    });
    expect(cycle.status).toBe('DRAFT');
    await ports.commands.transitionReviewCycle({ cycleId: cycle.id, status: 'OPEN' });

    const objective = await ports.commands.createObjective({
      cycleId: cycle.id,
      employmentId: DEMO_EMPLOYMENT_MME_N,
      title: 'Objectif test',
    });
    const updated = await ports.commands.updateObjective({ objectiveId: objective.id, progress: 100 });
    expect(updated.status).toBe('DONE');

    const evaluation = await ports.commands.createEvaluation({
      cycleId: cycle.id,
      employmentId: DEMO_EMPLOYMENT_MME_N,
    });
    // Circuit : auto-évaluation → manager → DRH → direction.
    await ports.commands.submitSelfEvaluation({
      evaluationId: evaluation.id,
      rating: 4,
      comment: 'Bonne année',
      actorEmploymentId: DEMO_EMPLOYMENT_MME_N,
    });
    const submitted = await ports.commands.updateEvaluation({
      evaluationId: evaluation.id,
      rating: 4,
      status: 'SUBMITTED',
    });
    expect(submitted.status).toBe('SUBMITTED');
    await ports.commands.updateEvaluation({ evaluationId: evaluation.id, status: 'VALIDATED' });
    const approved = await ports.commands.updateEvaluation({ evaluationId: evaluation.id, status: 'APPROVED' });
    expect(approved.status).toBe('APPROVED');

    const skill = await ports.commands.addSkill({ personId: DEMO_PERSON_MME_N, name: 'Recherche', level: 4 });
    expect(skill.level).toBe(4);
  });

  it('fait circuler une note de frais DRAFT → SUBMITTED → APPROVED → PAID', async () => {
    const ports = createPorts();
    const claim = await ports.commands.createExpenseClaim({
      employmentId: DEMO_EMPLOYMENT_ALI,
      kind: 'mission',
      label: 'Frais test',
      amount: 10000,
      incurredAt: '2030-03-10',
    });
    expect(claim.status).toBe('DRAFT');

    const assignment = (await ports.repositories.assignments.listByEmployment(DEMO_EMPLOYMENT_ALI, '2030-03-10'))[0];
    const submitted = await ports.commands.submitExpenseClaim({ claimId: claim.id, assignmentId: assignment.id });
    expect(submitted.status).toBe('SUBMITTED');
    expect(submitted.approverEmploymentId).toBeTruthy();

    const approved = await ports.commands.decideExpenseClaim({
      claimId: claim.id,
      decision: 'approve',
      actorEmploymentId: submitted.approverEmploymentId!,
    });
    expect(approved.status).toBe('APPROVED');

    const paid = await ports.commands.decideExpenseClaim({
      claimId: claim.id,
      decision: 'pay',
      actorEmploymentId: DEMO_EMPLOYMENT_MME_N,
    });
    expect(paid.status).toBe('PAID');
  });
});

describe('référentiel professionnel et durcissement (ajustement.md)', () => {
  it('lie métier ↔ emploi et poste ↔ emploi, et impose l’emploi exercé', async () => {
    const ports = createPorts();

    const fn = await ports.commands.createJobFunction({ code: 'FN-TEST', name: 'Fonction test' });
    const link = await ports.commands.linkJobFunction({ jobId: 'job-administration', functionId: fn.id });
    expect(link.functionId).toBe(fn.id);
    const jobLinks = await ports.repositories.jobEmployments.listByJob('job-administration');
    expect(jobLinks.some((item) => item.functionId === fn.id)).toBe(true);

    const posLink = await ports.commands.addPositionFunction({
      positionId: 'position-enseignant-fil-gl',
      functionId: fn.id,
      primary: false,
    });
    expect(posLink.primary).toBe(false);

    // Emploi neuf pour éviter les conflits de quotité avec Ali.
    const person = await ports.commands.createPerson({ firstName: 'Ref', lastName: 'Test' });
    const employment = await ports.commands.createEmployment({
      personId: person.id,
      legalEmployerDimensionId: demoDimensionId('UNIV'),
      contractType: 'CDI',
      startDate: '2026-01-01',
    });

    // Le poste a désormais 2 emplois : l'affectation doit préciser functionId.
    await expect(
      ports.commands.assignPosition({
        employmentId: employment.id,
        positionId: 'position-enseignant-fil-gl',
        kind: 'secondary',
        startDate: '2027-01-01',
        fte: 0.1,
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION' });

    const assignment = await ports.commands.assignPosition({
      employmentId: employment.id,
      positionId: 'position-enseignant-fil-gl',
      kind: 'secondary',
      functionId: fn.id,
      startDate: '2027-01-01',
      fte: 0.1,
    });
    expect(assignment.functionId).toBe(fn.id);

    // Une fonction non associée au poste est refusée.
    await expect(
      ports.commands.assignPosition({
        employmentId: employment.id,
        positionId: 'position-enseignant-fil-gl',
        kind: 'secondary',
        functionId: 'fn-direction',
        startDate: '2027-02-01',
        fte: 0.1,
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION' });
  });

  it('un seul emploi principal par poste', async () => {
    const ports = createPorts();
    await ports.commands.addPositionFunction({
      positionId: 'position-enseignant-info',
      functionId: 'fn-gestionnaire-rh',
      primary: true,
    });
    const links = await ports.repositories.positionEmployments.listByPosition('position-enseignant-info');
    expect(links.filter((link) => link.primary && link.validTo === null)).toHaveLength(1);
  });

  it('enregistre un avenant et l’applique au contrat', async () => {
    const ports = createPorts();
    const amendment = await ports.commands.createEmploymentAmendment({
      employmentId: DEMO_EMPLOYMENT_ALI,
      field: 'weeklyHours',
      newValue: '35',
      reason: 'Passage à 4/5',
      effectiveDate: '2026-01-01',
    });
    expect(amendment.field).toBe('weeklyHours');
    const employment = await ports.repositories.employments.get(DEMO_EMPLOYMENT_ALI);
    expect(employment.weeklyHours).toBe(35);
    const amendments = await ports.repositories.employmentAmendments.listByEmployment(DEMO_EMPLOYMENT_ALI);
    expect(amendments.some((item) => item.id === amendment.id)).toBe(true);
  });

  it('déclare un accident du travail avec échéance CNSS à J+2', async () => {
    const ports = createPorts();
    const incident = await ports.commands.declareWorkIncident({
      employmentId: DEMO_EMPLOYMENT_ALI,
      kind: 'ACCIDENT',
      occurredAt: '2026-03-10',
      description: 'Chute dans les escaliers',
    });
    expect(incident.status).toBe('DECLARED');
    expect(incident.declarationDueAt).toBe('2026-03-12');
    const updated = await ports.commands.updateWorkIncident({ incidentId: incident.id, cnssDeclaredAt: '2026-03-11' });
    expect(updated.cnssDeclaredAt).toBe('2026-03-11');
  });

  it('gère un plan de succession sur un poste', async () => {
    const ports = createPorts();
    const plan = await ports.commands.createSuccessionPlan({
      positionId: 'position-dir-rh',
      successorEmploymentId: DEMO_EMPLOYMENT_MME_N,
      readiness: 3,
    });
    expect(plan.status).toBe('IDENTIFIED');
    const updated = await ports.commands.updateSuccessionPlan({ planId: plan.id, readiness: 5, status: 'READY' });
    expect(updated.status).toBe('READY');
    const plans = await ports.repositories.successionPlans.listByPosition('position-dir-rh');
    expect(plans.length).toBeGreaterThanOrEqual(1);
  });

  it('refuse un CDD de plus de 24 mois sans dérogation', async () => {
    const ports = createPorts();
    const person = await ports.commands.createPerson({ firstName: 'CDD', lastName: 'Long' });
    await expect(
      ports.commands.createEmployment({
        personId: person.id,
        legalEmployerDimensionId: demoDimensionId('UNIV'),
        contractType: 'CDD',
        startDate: '2026-01-01',
        endDate: '2029-01-01',
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION' });
    const ok = await ports.commands.createEmployment({
      personId: person.id,
      legalEmployerDimensionId: demoDimensionId('UNIV'),
      contractType: 'CDD',
      startDate: '2026-01-01',
      endDate: '2027-12-31',
    });
    expect(ok.contractType).toBe('CDD');
  });

  it('génère les tâches d’onboarding à l’embauche et journalise les actions', async () => {
    const ports = createPorts();
    const openings = await ports.repositories.openings.list({ pageSize: 10 });
    const opening = openings.items.find((item) => item.status === 'OPEN') ?? openings.items[0];
    const application = await ports.commands.createApplication({
      openingId: opening.id,
      firstName: 'Audit',
      lastName: 'Test',
      email: 'audit@test.local',
    });
    await ports.commands.advanceApplication({ applicationId: application.id, stage: 'SCREENING' });
    await ports.commands.addInterview({
      applicationId: application.id,
      at: '2030-06-01T10:00',
      kind: 'technique',
      rating: 4,
    });
    await ports.commands.advanceApplication({ applicationId: application.id, stage: 'OFFER' });
    const { employment } = await ports.commands.hireApplication({
      applicationId: application.id,
      legalEmployerDimensionId: demoDimensionId('UNIV'),
      contractType: 'CDI',
      startDate: '2026-06-01',
    });
    const tasks = await ports.repositories.journeyTasks.listByEmployment(employment.id);
    expect(tasks.filter((task) => task.kind === 'ONBOARDING').length).toBe(4);

    const audit = await ports.repositories.auditEvents.list({ page: 1, pageSize: 50 });
    expect(audit.items.some((event) => event.action === 'application.hire')).toBe(true);
    expect(audit.items.every((event) => event.summary.length > 0)).toBe(true);
  });

  it(' rattache une offre à un poste et refuse les doublons ouverts', async () => {
    const ports = createPorts();
    const positions = await ports.repositories.positions.list({ pageSize: 50 });
    const openings = await ports.repositories.openings.list({ pageSize: 50 });
    const openPositionIds = new Set(
      openings.items.filter((item) => item.status === 'OPEN').map((item) => item.positionId),
    );
    const vacant = positions.items.find((item) => item.occupancy.vacant && !openPositionIds.has(item.id));
    expect(vacant).toBeDefined();

    const opening = await ports.commands.createOpening({
      code: 'OFF-TEST-1',
      positionId: vacant!.id,
      openings: 2,
    });
    // Intitulé par défaut : celui du poste.
    expect(opening.title).toBe(vacant!.title);
    expect(opening.positionId).toBe(vacant!.id);

    // Un second offre ouverte sur le même poste est refusée.
    await expect(ports.commands.createOpening({ code: 'OFF-TEST-2', positionId: vacant!.id })).rejects.toMatchObject({
      code: 'CONFLICT',
    });

    // Un poste inexistant est refusé.
    await expect(
      ports.commands.createOpening({ code: 'OFF-TEST-3', positionId: 'position-inconnu' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });

    // Le filtre dimensionId se résout via le poste.
    const byDimension = await ports.repositories.openings.list({
      pageSize: 50,
      dimensionId: vacant!.dimensionId,
    });
    expect(byDimension.items.some((item) => item.id === opening.id)).toBe(true);
  });
});

describe('durcissement conformité (audit B)', () => {
  it('gère une demande d’heures supplémentaires avec majoration et valideur', async () => {
    const ports = createPorts();
    const request = await ports.commands.requestOvertime({
      employmentId: DEMO_EMPLOYMENT_ALI,
      date: '2026-05-09', // samedi
      minutes: 180,
      period: 'WEEKEND',
      reason: 'Inventaire laboratoire',
    });
    expect(request.rate).toBe(0.5);
    expect(request.status).toBe('PENDING');

    const decided = await ports.commands.decideOvertimeRequest({
      requestId: request.id,
      decision: 'approve',
      actorEmploymentId: 'employment-paul-ekoue',
    });
    expect(decided.status).toBe('APPROVED');

    const audit = await ports.repositories.auditEvents.list({ page: 1, pageSize: 50 });
    expect(audit.items.some((event) => event.action === 'overtime.request')).toBe(true);
    expect(audit.items.some((event) => event.action === 'overtime.decide')).toBe(true);
  });

  it('refuse la validation de ses propres heures supplémentaires', async () => {
    const ports = createPorts();
    const request = await ports.commands.requestOvertime({
      employmentId: DEMO_EMPLOYMENT_ALI,
      date: '2026-05-11',
      minutes: 60,
      period: 'DAY',
    });
    await expect(
      ports.commands.decideOvertimeRequest({
        requestId: request.id,
        decision: 'approve',
        actorEmploymentId: DEMO_EMPLOYMENT_ALI,
      }),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('masque les dossiers relations confidentiels hors gestion RH', async () => {
    const hrPorts = createDemoRhPorts({ persist: false, latencyMs: 0, defaultRole: 'hr-responsible' });
    const employeePorts = createDemoRhPorts({ persist: false, latencyMs: 0, defaultRole: 'employee' });
    const auditorPorts = createDemoRhPorts({ persist: false, latencyMs: 0, defaultRole: 'auditor' });

    // Crée un dossier confidentiel via les ports RH.
    await hrPorts.commands.createRelationCase({
      personId: DEMO_PERSON_MME_N,
      kind: 'DISCIPLINARY',
      subject: 'Test confidentiel',
      confidential: true,
    });

    const hrList = await hrPorts.repositories.relationCases.list({ page: 1, pageSize: 50 });
    const confidential = hrList.items.find((item) => item.subject === 'Test confidentiel');
    expect(confidential?.confidential).toBe(true);

    const employeeList = await employeePorts.repositories.relationCases.list({ page: 1, pageSize: 50 });
    expect(employeeList.items.some((item) => item.subject === 'Test confidentiel')).toBe(false);

    const auditorList = await auditorPorts.repositories.relationCases.list({ page: 1, pageSize: 50 });
    expect(auditorList.items.some((item) => item.subject === 'Test confidentiel')).toBe(false);
    await expect(auditorPorts.repositories.relationCases.get(confidential!.id)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('accrédite le droit légal de congé payé à la création d’un emploi', async () => {
    const ports = createPorts();
    const person = await ports.commands.createPerson({ firstName: 'Accrual', lastName: 'Test' });
    const employment = await ports.commands.createEmployment({
      personId: person.id,
      legalEmployerDimensionId: demoDimensionId('UNIV'),
      contractType: 'CDI',
      startDate: '2026-01-05',
    });
    const allocations = await ports.repositories.leaveAllocations.list({ employmentId: employment.id });
    const cp = allocations.items.find((item) => item.allocated === 24);
    expect(cp).toBeDefined();
    expect(cp!.fromDate).toBe('2026-01-05');
  });

  it('exige le motif de départ et génère le parcours de sortie', async () => {
    const ports = createPorts();
    await expect(
      ports.commands.endEmployment({ employmentId: DEMO_EMPLOYMENT_ALI, endDate: '2026-12-31' }),
    ).rejects.toMatchObject({ code: 'VALIDATION' });

    const ended = await ports.commands.endEmployment({
      employmentId: DEMO_EMPLOYMENT_ALI,
      endDate: '2026-12-31',
      reason: 'RESIGNATION',
      noticeEndDate: '2026-12-15',
    });
    expect(ended.departureReason).toBe('RESIGNATION');
    expect(ended.noticeEndDate).toBe('2026-12-15');
    const tasks = await ports.repositories.journeyTasks.listByEmployment(DEMO_EMPLOYMENT_ALI);
    const offboarding = tasks.filter((task) => task.kind === 'OFFBOARDING');
    expect(offboarding.length).toBeGreaterThanOrEqual(4);
    expect(offboarding.some((task) => task.title.includes('Attestation'))).toBe(true);
  });

  it('ouvre un dossier disciplinaire confidentiel en cas de licenciement', async () => {
    const ports = createPorts();
    await ports.commands.endEmployment({
      employmentId: DEMO_EMPLOYMENT_ALI,
      endDate: '2026-12-31',
      reason: 'DISMISSAL',
    });
    const cases = await ports.repositories.relationCases.list({ page: 1, pageSize: 50 });
    const dismissal = cases.items.find((item) => item.kind === 'DISCIPLINARY' && item.confidential);
    expect(dismissal).toBeDefined();
    expect(dismissal!.subject).toContain('Licenciement');
  });
});

describe('data/demo — planification du temps', () => {
  const nextMonday = () => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + ((8 - date.getUTCDay()) % 7 || 7) + 70);
    return date.toISOString().slice(0, 10);
  };

  it('publie un motif, l’affecte et bloque une nuit illégale', async () => {
    const ports = createPorts();
    const template = await ports.commands.publishDayTemplate({
      code: 'N12',
      name: 'Nuit 12 h',
      effectiveFrom: '2024-01-01',
      definition: { mode: 'FIXED', segments: [{ start: 1080, end: 1800, nature: 'WORK' }], tolerance: { lateMinutes: 5, earlyMinutes: 5 } },
    });
    const pattern = await ports.commands.publishWorkPattern({
      code: 'N12-HEB',
      name: 'Nuits',
      effectiveFrom: '2024-01-01',
      definition: { kind: 'CYCLE', positions: [template.id, null, null], holidays: 'WORK' },
    });
    await expect(
      ports.commands.assignSchedule({ target: { type: 'EMPLOYMENT', id: DEMO_EMPLOYMENT_ALI }, patternId: pattern.id, startDate: nextMonday() }),
    ).rejects.toThrow('nuit');
    const time = await ports.repositories.time.get();
    expect(time.schedules.some((s) => s.patternId === pattern.id)).toBe(false);
  });

  it('clôture une période une seule fois et la verrouille', async () => {
    const ports = createPorts();
    const month = '2025-02';
    await ports.commands.closeTimePeriod({ month });
    await expect(ports.commands.closeTimePeriod({ month })).rejects.toThrow();
    await expect(
      ports.commands.checkIn({ employmentId: DEMO_EMPLOYMENT_ALI, logType: 'IN', at: '2025-02-10T08:00' }),
    ).rejects.toThrow('clôturée');
    const time = await ports.repositories.time.get();
    expect(time.closures.map((c) => c.month)).toEqual([month]);
  });

  it('interdit de s’accorder une dérogation', async () => {
    const ports = createPorts();
    await expect(
      ports.commands.grantRuleWaiver({ ruleId: 'rule-daily-rest', employmentId: DEMO_EMPLOYMENT_MME_N, from: '2027-01-01', to: '2027-01-31', reason: 'x' }),
    ).rejects.toThrow();
  });
});
