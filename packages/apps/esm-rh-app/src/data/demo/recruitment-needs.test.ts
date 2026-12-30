import { describe, expect, it } from 'vitest';
import { createDemoRhPorts } from './index';
import { DEMO_EMPLOYMENT_ALI, DEMO_EMPLOYMENT_MME_N } from './seed';
import { DEFAULT_NEED_PROCESS, needStatus } from '../../domain/recrutement/needs';

const POSITION = 'position-enseignant-fil-gl';

function createPorts(role: 'hr-manager' | 'hr-responsible' = 'hr-responsible') {
  return createDemoRhPorts({ persist: false, latencyMs: 0, defaultRole: role });
}

type Ports = ReturnType<typeof createPorts>;

const create = (ports: Ports, extra = {}) =>
  ports.commands.createRecruitmentNeed({
    positionId: POSITION,
    headcount: 1,
    contractType: 'CDI',
    justification: 'Départ à remplacer',
    strategy: 'INTERNAL_THEN_EXTERNAL',
    requestedBy: DEMO_EMPLOYMENT_ALI,
    ...extra,
  });

async function approve(ports: Ports, needId: string) {
  await ports.commands.recordNeedActivity({ needId, activityId: 'hr-review', succeeded: true });
  await ports.commands.recordNeedActivity({ needId, activityId: 'budget', succeeded: true, evidence: 'Visa DAF 12' });
  return ports.commands.recordNeedActivity({ needId, activityId: 'decision', succeeded: true });
}

describe('recrutement — besoins', () => {
  it('suit le circuit jusqu’à l’approbation puis donne une offre', async () => {
    const ports = createPorts();
    // La graine porte déjà une offre ouverte sur ce poste.
    await ports.commands.updateOpening({ openingId: 'opening-ens-info', status: 'CANCELLED' });
    const need = await create(ports);
    expect(needStatus(need)).toBe('IN_REVIEW');
    await expect(
      ports.commands.recordNeedActivity({ needId: need.id, activityId: 'decision', succeeded: true }),
    ).rejects.toThrow(/attend/);
    const offer = { code: 'OFF-B1', positionId: POSITION, needId: need.id };
    await expect(ports.commands.createOpening(offer)).rejects.toThrow(/approuvé/);
    expect(needStatus(await approve(ports, need.id))).toBe('APPROVED');
    await expect(ports.commands.createOpening(offer)).resolves.toMatchObject({ needId: need.id, openings: 1 });
    await expect(ports.commands.cancelRecruitmentNeed(need.id)).rejects.toThrow(/offre/);
  });

  it('exige le justificatif du budget et permet la reprise après un refus du service', async () => {
    const ports = createPorts();
    const { id: needId } = await create(ports);
    await expect(ports.commands.recordNeedActivity({ needId, activityId: 'budget', succeeded: true })).rejects.toThrow(
      /justificatif/,
    );
    const refused = await ports.commands.recordNeedActivity({
      needId,
      activityId: 'budget',
      succeeded: false,
      evidence: 'Courrier 4',
      reason: 'Crédits épuisés',
    });
    expect(needStatus(refused)).toBe('IN_REVIEW');
  });

  it('rejette sur un refus d’approbation motivé', async () => {
    const ports = createPorts();
    const { id: needId } = await create(ports);
    const input = { needId, activityId: 'hr-review', succeeded: false };
    await expect(ports.commands.recordNeedActivity(input)).rejects.toThrow(/motivé/);
    expect(needStatus(await ports.commands.recordNeedActivity({ ...input, reason: 'Gel des postes' }))).toBe(
      'REJECTED',
    );
  });

  it('protège la décision : ni le demandeur, ni un rôle sans pouvoir', async () => {
    const own = createPorts();
    const mine = await create(own, { requestedBy: DEMO_EMPLOYMENT_MME_N });
    await expect(
      own.commands.recordNeedActivity({ needId: mine.id, activityId: 'hr-review', succeeded: true }),
    ).rejects.toThrow(/propre/);

    const ports = createPorts('hr-manager');
    const { id } = await create(ports);
    await expect(approve(ports, id)).rejects.toThrow(/non autorisée/);
  });

  it('refuse un second besoin ouvert sur le même poste', async () => {
    const ports = createPorts();
    const { id } = await create(ports);
    await expect(create(ports)).rejects.toThrow(/déjà en cours/);
    await ports.commands.cancelRecruitmentNeed(id);
    await expect(create(ports)).resolves.toBeDefined();
  });

  it('applique le circuit propre à la Dimension du poste', async () => {
    const ports = createPorts();
    const position = await ports.repositories.positions.get(POSITION);
    const [hrReview] = DEFAULT_NEED_PROCESS.activities;
    await ports.commands.saveProcessDefinition({
      ...DEFAULT_NEED_PROCESS,
      dimensionId: position.dimensionId,
      activities: [hrReview],
    });
    const need = await create(ports);
    expect(need.process.activities.map((a) => a.activityId)).toEqual(['hr-review']);
  });
});
