import { describe, expect, it } from 'vitest';
import { addDays, todayDateOnly } from '../../domain/dates';
import { isAssignmentInEffectAt } from '../../domain/hr';
import { renderTemplate, type ActValues } from '../../domain/mobilite/acts';
import { createDemoRhPorts } from '.';
import { DEMO_EMPLOYMENT_ALI, DEMO_EMPLOYMENT_MME_N } from './seed';

const today = todayDateOnly();
const all = { page: 1, pageSize: 10000 };

async function setup() {
  const ports = createDemoRhPorts({ persist: false, latencyMs: 0 });
  const { repositories, commands } = ports;
  const assignments = (await repositories.assignments.list(all)).items.filter(
    (a) => a.kind === 'primary' && a.startDate < today && isAssignmentInEffectAt(a, today),
  );
  const source = assignments.find((a) => a.employmentId === DEMO_EMPLOYMENT_ALI)!;
  // Jamais la gestionnaire connectée : elle ne traite pas son propre dossier.
  const other = assignments.find(
    (a) => a.employmentId !== DEMO_EMPLOYMENT_ALI && a.employmentId !== DEMO_EMPLOYMENT_MME_N,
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
  const openCall = async () => {
    const position = await vacant('APPEL-1');
    const posting = await commands.createPosting({
      title: 'Appel test',
      positionId: position.id,
      typeCode: 'TRANSFER',
      opensOn: today,
      closesOn: addDays(today, 10),
      seats: 1,
    });
    await commands.setPostingStatus({ postingId: posting.id, status: 'OPEN' });
    return posting;
  };
  return { ...ports, source, other, vacant, openCall };
}

describe('appels à candidatures', () => {
  it('une personne retenue obtient un dossier, et les autres sont informées', async () => {
    const { commands, repositories, other, openCall } = await setup();
    const posting = await openCall();
    const first = await commands.applyToPosting({
      postingId: posting.id,
      employmentId: DEMO_EMPLOYMENT_ALI,
      motivation: 'Motivé',
    });
    await commands.applyToPosting({ postingId: posting.id, employmentId: other.employmentId, motivation: 'Aussi' });
    await expect(
      commands.applyToPosting({ postingId: posting.id, employmentId: DEMO_EMPLOYMENT_ALI, motivation: 'Encore' }),
    ).rejects.toThrow('existe déjà');

    const movement = await commands.selectCandidacy({ candidacyId: first.id, effectiveDate: today });
    expect(movement).toMatchObject({ originCode: 'APPLICATION', status: 'DRAFT' });
    const [view] = await repositories.mobility.postings();
    expect(view.posting.status).toBe('FILLED');
    expect(view.candidacies.map((c) => c.status).sort()).toEqual(['NOT_SELECTED', 'SELECTED']);
    expect((await repositories.mobility.notifications(other.employmentId)).length).toBeGreaterThan(0);

    await commands.cancelMovement({ caseId: movement.id, note: 'Désistement' });
    const [after] = await repositories.mobility.postings();
    expect(after.posting.status).toBe('CLOSED');
    expect(after.candidacies.find((c) => c.id === first.id)!.status).toBe('SHORTLISTED');
  });
});

describe('réorganisation en masse', () => {
  it('permute deux personnes en un seul lot, de la soumission à la prise de fonction', async () => {
    const { commands, repositories, source, other } = await setup();
    const input = {
      name: 'Réorganisation test',
      typeCode: 'REDEPLOYMENT',
      originCode: 'ORGANISATION',
      reasonCode: 'RESTRUCTURING',
      effectiveDate: today,
      together: true,
      lines: [
        { employmentId: DEMO_EMPLOYMENT_ALI, positionId: other.positionId, fte: source.fte },
        { employmentId: other.employmentId, positionId: source.positionId, fte: other.fte },
      ],
    };
    const preview = await repositories.mobility.previewBatch(input);
    expect(preview.flatMap((p) => p.findings).filter((f) => f.code === 'TARGET_VACANT')).toEqual([]);

    const batchId = await commands.createMovementBatch(input);
    expect(await commands.submitBatch({ batchId })).toEqual({ done: 2, errors: [] });
    for (let round = 0; round < 3; round += 1) {
      for (const movement of await repositories.mobility.list()) {
        const { steps } = await repositories.mobility.get(movement.id);
        const step = steps.find((s) => s.order === movement.currentStep);
        if (movement.status !== 'IN_REVIEW' || !step) continue;
        await commands.decideMovementStep({
          caseId: movement.id,
          outcome: 'FAVOURABLE',
          actorEmploymentId: step.approverEmploymentId ?? 'employment-tiers',
        });
      }
    }
    await commands.decideBatch({ batchId, reference: 'DEC-R', authority: 'DG', decidedOn: today });
    expect(await commands.executeBatch({ batchId, takenOfficeOn: today })).toEqual({ done: 2, errors: [] });
    expect((await repositories.assignments.get(source.id)).endDate).toBe(addDays(today, -1));
  });

  it('n’anticipe pas une date d’effet future', async () => {
    const { commands, repositories, source, vacant } = await setup();
    const position = await vacant('FUTUR-1');
    const batchId = await commands.createMovementBatch({
      name: 'Plus tard',
      typeCode: 'REDEPLOYMENT',
      originCode: 'HR',
      reasonCode: 'RESTRUCTURING',
      effectiveDate: addDays(today, 30),
      together: true,
      lines: [{ employmentId: DEMO_EMPLOYMENT_ALI, positionId: position.id, fte: source.fte }],
    });
    await commands.submitBatch({ batchId });
    let [movement] = await repositories.mobility.list();
    while (movement.status === 'IN_REVIEW') {
      const { steps } = await repositories.mobility.get(movement.id);
      await commands.decideMovementStep({
        caseId: movement.id,
        outcome: 'FAVOURABLE',
        actorEmploymentId: steps[movement.currentStep].approverEmploymentId ?? 'employment-tiers',
      });
      [movement] = await repositories.mobility.list();
    }
    await commands.decideBatch({ batchId, reference: 'DEC-F', authority: 'DG', decidedOn: today });
    const result = await commands.executeBatch({ batchId, takenOfficeOn: today });
    expect(result.done).toBe(0);
    expect(result.errors).toHaveLength(1);
    expect((await repositories.assignments.get(source.id)).endDate).toBe(source.endDate);
  });

  it('refuse deux lignes pour la même personne sans rien créer', async () => {
    const { commands, repositories, source } = await setup();
    const line = { employmentId: DEMO_EMPLOYMENT_ALI, positionId: source.positionId, fte: 1 };
    await expect(
      commands.createMovementBatch({
        name: 'x',
        typeCode: 'REDEPLOYMENT',
        originCode: 'HR',
        reasonCode: 'OTHER',
        effectiveDate: today,
        together: false,
        lines: [line, line],
      }),
    ).rejects.toThrow();
    expect(await repositories.mobility.list()).toEqual([]);
  });
});

describe('pièces, actes et relances', () => {
  it('conserve un fichier, refuse un format inconnu et fige l’acte émis', async () => {
    const { commands, repositories, vacant, source } = await setup();
    const position = await vacant('ACTE-1');
    const movement = await commands.createMovement({
      employmentId: DEMO_EMPLOYMENT_ALI,
      typeCode: 'SECONDMENT',
      originCode: 'HR',
      reasonCode: 'SERVICE_NEED',
      target: { positionId: position.id, fte: source.fte },
      effectiveDate: today,
      plannedEndDate: addDays(today, 10),
    });
    const attach = (name: string) =>
      commands.addMovementDocument({
        caseId: movement.id,
        kind: 'Note',
        reference: 'N1',
        file: new File(['contenu'], name),
      });
    await expect(attach('virus.exe')).rejects.toThrow('Format');
    await attach('note.pdf');
    const [document] = (await repositories.mobility.get(movement.id)).documents;
    expect((await repositories.mobility.file(document.fileId!)).size).toBe(7);

    await expect(commands.issueAct({ caseId: movement.id, templateId: 'temporary' })).rejects.toThrow();
    await commands.submitMovement({ caseId: movement.id });
    const [step] = (await repositories.mobility.get(movement.id)).steps;
    await commands.decideMovementStep({
      caseId: movement.id,
      outcome: 'FAVOURABLE',
      actorEmploymentId: step.approverEmploymentId ?? 'employment-tiers',
    });
    const act = await commands.issueAct({ caseId: movement.id, templateId: 'temporary' });
    expect(act.body).toContain('ACTE-1');
    expect(act.body).not.toContain('{{');

    const due = await repositories.mobility.reminders();
    expect(due.some((r) => r.caseId === movement.id && r.kind === 'TAKE_OFFICE')).toBe(true);
  });

  it('laisse visible un champ de modèle inconnu', () => {
    expect(renderTemplate('{{agent}} {{inconnu}}', { agent: 'A' } as ActValues)).toBe('A {{inconnu}}');
  });
});
