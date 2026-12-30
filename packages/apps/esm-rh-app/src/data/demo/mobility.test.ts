import { describe, expect, it } from 'vitest';
import { addDays, todayDateOnly } from '../../domain/dates';
import { countsForFte, isAssignmentInEffectAt } from '../../domain/hr';
import type { MovementInput } from '../ports/mobility';
import { createDemoRhPorts } from '.';
import { DEMO_EMPLOYMENT_ALI, DEMO_EMPLOYMENT_MME_N } from './seed';

const today = todayDateOnly();

/** Un poste neuf et libre, et l'affectation principale de la personne déplacée. */
async function setup() {
  const ports = createDemoRhPorts({ persist: false, latencyMs: 0 });
  const { repositories, commands } = ports;
  const all = { page: 1, pageSize: 10000 };
  const assignments = (await repositories.assignments.list(all)).items;
  const source = assignments.find(
    (a) => a.employmentId === DEMO_EMPLOYMENT_ALI && a.kind === 'primary' && isAssignmentInEffectAt(a, today),
  )!;
  const origin = await repositories.positions.get(source.positionId);
  const vacant = (code: string) =>
    commands.createPosition({
      code,
      title: code,
      jobId: origin.jobId,
      dimensionId: origin.dimensionId,
      validFrom: addDays(today, -1),
    });
  const target = await vacant('MOB-TEST-1');
  const input = (patch: Partial<MovementInput> = {}): MovementInput => ({
    employmentId: DEMO_EMPLOYMENT_ALI,
    typeCode: 'TRANSFER',
    originCode: 'HR',
    reasonCode: 'SERVICE_NEED',
    target: { positionId: target.id, fte: source.fte },
    effectiveDate: today,
    ...patch,
  });
  const assignment = (id: string) => repositories.assignments.get(id);
  /** Fait passer toutes les étapes par un tiers habilité. */
  const approve = async (caseId: string) => {
    let dossier = await repositories.mobility.get(caseId);
    while (dossier.movement.status === 'IN_REVIEW') {
      const step = dossier.steps.find(
        (s) => s.round === dossier.movement.round && s.order === dossier.movement.currentStep,
      )!;
      const actor = step.approverEmploymentId ?? 'employment-tiers';
      await commands.decideMovementStep({ caseId, outcome: 'FAVOURABLE', actorEmploymentId: actor });
      dossier = await repositories.mobility.get(caseId);
    }
    if (dossier.movement.status === 'APPROVED') {
      await commands.recordMovementDecision({ caseId, reference: 'DEC-1', authority: 'DG', decidedOn: today });
    }
  };
  const decided = async (patch: Partial<MovementInput> = {}) => {
    const movement = await commands.createMovement(input(patch));
    await commands.submitMovement({ caseId: movement.id });
    await approve(movement.id);
    return movement.id;
  };
  return { ...ports, source, target, vacant, input, assignment, decided, approve };
}

describe('mobilité', () => {
  it('une mutation clôt l’ancienne affectation et en crée une nouvelle', async () => {
    const { commands, repositories, source, target, decided, assignment } = await setup();
    const caseId = await decided();
    await commands.executeMovement({ caseId, takenOfficeOn: today });

    const dossier = await repositories.mobility.get(caseId);
    expect(dossier.movement.status).toBe('COMPLETED');
    expect((await assignment(source.id)).endDate).toBe(addDays(today, -1));
    const created = await assignment(dossier.execution!.createdAssignmentId!);
    expect(created).toMatchObject({ positionId: target.id, kind: 'primary', startDate: today });
    expect(dossier.decision?.reference).toBe('DEC-1');
    expect(dossier.events.map((e) => e.action)).toContain('execute');
  });

  it('un détachement réserve le poste d’origine, puis le retour le rend', async () => {
    const { commands, repositories, source, decided, assignment } = await setup();
    // L'organisation choisit de rendre la limite de prolongation bloquante.
    const config = await repositories.mobility.config();
    const rule = config.types.find((t) => t.code === 'SECONDMENT')!.rules.find((r) => r.rule === 'MAX_EXTENSIONS')!;
    rule.severity = 'BLOCKING';
    await commands.saveMobilityConfig(config);
    const caseId = await decided({ typeCode: 'SECONDMENT', plannedEndDate: addDays(today, 90) });
    await commands.executeMovement({ caseId, takenOfficeOn: today });

    let origin = await assignment(source.id);
    expect(origin.endDate).toBe(source.endDate);
    expect(countsForFte(origin, today)).toBe(false);
    expect((await repositories.mobility.get(caseId)).movement.status).toBe('IN_FORCE');

    await commands.extendMovement({ caseId, plannedEndDate: addDays(today, 120), note: 'Besoin maintenu' });
    await expect(
      commands.extendMovement({ caseId, plannedEndDate: addDays(today, 150), note: 'Encore' }),
    ).rejects.toThrow('prolongation');

    await commands.endMovement({ caseId, lastDay: today, note: 'Fin de mission' });
    origin = await assignment(source.id);
    expect(countsForFte(origin, addDays(today, 1))).toBe(true);
    expect((await repositories.mobility.get(caseId)).movement.status).toBe('COMPLETED');
  });

  it('un intérim s’ajoute au poste principal, même sur un poste occupé', async () => {
    const { commands, repositories, source, decided, assignment } = await setup();
    const occupied = (await repositories.assignments.list({ page: 1, pageSize: 10000 })).items.find(
      (a) => a.employmentId !== DEMO_EMPLOYMENT_ALI && a.kind === 'primary' && isAssignmentInEffectAt(a, today),
    )!;
    const caseId = await decided({
      typeCode: 'INTERIM',
      reasonCode: 'ABSENCE',
      target: { positionId: occupied.positionId, fte: 1 },
      plannedEndDate: addDays(today, 30),
    });
    await commands.executeMovement({ caseId, takenOfficeOn: today });
    const dossier = await repositories.mobility.get(caseId);
    const created = await assignment(dossier.execution!.createdAssignmentId!);
    expect(created).toMatchObject({ kind: 'interim', cumulative: true });
    expect((await assignment(source.id)).suspensions).toBeUndefined();
  });

  it('refuse un poste sans place libre, une origine non admise et une auto-décision', async () => {
    const { commands, repositories, input, source } = await setup();
    const taken = (await repositories.assignments.list({ page: 1, pageSize: 10000 })).items.find(
      (a) => a.employmentId === DEMO_EMPLOYMENT_MME_N && isAssignmentInEffectAt(a, today),
    )!;
    const blocked = await commands.createMovement(input({ target: { positionId: taken.positionId, fte: source.fte } }));
    await expect(commands.submitMovement({ caseId: blocked.id })).rejects.toThrow('place libre');

    const wrongOrigin = await commands.createMovement(input({ typeCode: 'VOLUNTARY_DEMOTION' }));
    await expect(commands.submitMovement({ caseId: wrongOrigin.id })).rejects.toThrow('Origine');

    const movement = await commands.createMovement(input());
    await commands.submitMovement({ caseId: movement.id });
    await expect(
      commands.decideMovementStep({
        caseId: movement.id,
        outcome: 'FAVOURABLE',
        actorEmploymentId: DEMO_EMPLOYMENT_ALI,
      }),
    ).rejects.toThrow();
  });

  it('une règle modifiée ne change pas un dossier déjà soumis', async () => {
    const { commands, repositories, input } = await setup();
    const movement = await commands.createMovement(input());
    await commands.submitMovement({ caseId: movement.id });
    const config = await repositories.mobility.config();
    const transfer = config.types.find((t) => t.code === 'TRANSFER')!;
    transfer.label = 'Mutation (nouvelle règle)';
    const saved = await commands.saveMobilityConfig(config);

    expect(saved.types.find((t) => t.code === 'TRANSFER')!.version).toBe(2);
    expect((await repositories.mobility.get(movement.id)).type.label).toBe('Mutation');
  });

  it('une permutation s’exécute entièrement ou pas du tout', async () => {
    const { commands, repositories, source, input, approve, assignment } = await setup();
    const other = (await repositories.assignments.list({ page: 1, pageSize: 10000 })).items.find(
      (a) =>
        a.employmentId !== DEMO_EMPLOYMENT_ALI &&
        a.employmentId !== DEMO_EMPLOYMENT_MME_N &&
        a.kind === 'primary' &&
        a.startDate < today &&
        isAssignmentInEffectAt(a, today),
    )!;
    const config = await repositories.mobility.config();
    config.types.find((t) => t.code === 'SWAP')!.active = true;
    await commands.saveMobilityConfig(config);

    const a = await commands.createMovement(
      input({ typeCode: 'SWAP', target: { positionId: other.positionId, fte: source.fte } }),
    );
    const b = await commands.createMovement(
      input({
        typeCode: 'SWAP',
        employmentId: other.employmentId,
        target: { positionId: source.positionId, fte: other.fte },
      }),
    );
    await commands.linkMovements({ caseId: a.id, otherCaseId: b.id });
    await commands.submitMovement({ caseId: a.id });
    await commands.submitMovement({ caseId: b.id });
    await approve(a.id);

    // L'autre dossier n'est pas décidé : rien ne bouge.
    await expect(commands.executeMovement({ caseId: a.id, takenOfficeOn: today })).rejects.toThrow();
    expect((await assignment(source.id)).endDate).toBe(source.endDate);

    await approve(b.id);
    await commands.executeMovement({ caseId: a.id, takenOfficeOn: today });
    expect((await assignment(source.id)).endDate).toBe(addDays(today, -1));
    expect((await assignment(other.id)).endDate).toBe(addDays(today, -1));
  });

  it('un retour saisi après le terme ne prolonge pas l’affectation temporaire', async () => {
    const { commands, repositories, decided, assignment, source } = await setup();
    const caseId = await decided({ typeCode: 'SECONDMENT', plannedEndDate: today });
    await commands.executeMovement({ caseId, takenOfficeOn: today });
    await commands.endMovement({ caseId, lastDay: today, note: 'Terme atteint' });
    const { execution } = await repositories.mobility.get(caseId);
    expect((await assignment(execution!.createdAssignmentId!)).endDate).toBe(today);
    expect((await assignment(source.id)).suspensions![0].to).toBe(today);
  });

  it('une étape se confie à un tiers, avec trace, mais jamais à la personne concernée', async () => {
    const { commands, repositories, input } = await setup();
    const movement = await commands.createMovement(input());
    await commands.submitMovement({ caseId: movement.id });
    await expect(
      commands.reassignMovementStep({ caseId: movement.id, employmentId: DEMO_EMPLOYMENT_ALI, note: 'x' }),
    ).rejects.toThrow();
    await commands.reassignMovementStep({ caseId: movement.id, employmentId: DEMO_EMPLOYMENT_MME_N, note: 'Absence' });
    const dossier = await repositories.mobility.get(movement.id);
    expect(dossier.steps[0].approverEmploymentId).toBe(DEMO_EMPLOYMENT_MME_N);
    expect(dossier.events.map((e) => e.action)).toContain('reassign');
  });

  it('une gestionnaire ne constate pas sa propre prise de fonction', async () => {
    // La personne connectée en démonstration est Mme N.
    const { commands, repositories } = createDemoRhPorts({ persist: false, latencyMs: 0 });
    const config = await repositories.mobility.config();
    config.types.find((t) => t.code === 'DELEGATION')!.active = true;
    await commands.saveMobilityConfig(config);
    const movement = await commands.createMovement({
      employmentId: DEMO_EMPLOYMENT_MME_N,
      typeCode: 'DELEGATION',
      originCode: 'HR',
      reasonCode: 'SERVICE_NEED',
      target: { fte: 1 },
      effectiveDate: today,
    });
    await commands.submitMovement({ caseId: movement.id });
    await commands.decideMovementStep({
      caseId: movement.id,
      outcome: 'FAVOURABLE',
      actorEmploymentId: 'employment-tiers',
    });
    await expect(commands.executeMovement({ caseId: movement.id, takenOfficeOn: today })).rejects.toThrow(
      'propre dossier',
    );
  });
});
