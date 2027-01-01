import { describe, expect, it } from 'vitest';
import { createDemoRhPorts } from './index';
import { DEMO_EMPLOYMENT_ALI, DEMO_EMPLOYMENT_MME_N, demoDimensionId } from './seed';

const OFFER = 'EXTERNAL:opening-ens-info';
const scores = (value: number) => ({ skills: value, experience: value, behaviour: value, motivation: value });

async function setup() {
  const ports = createDemoRhPorts({ persist: false, latencyMs: 0, defaultRole: 'hr-responsible' });
  const ids: string[] = [];
  for (const [firstName, score] of [
    ['A', 16],
    ['B', 12],
    ['C', 9],
  ] as const) {
    const { id } = await ports.commands.createApplication({ openingId: 'opening-ens-info', firstName, lastName: 'T' });
    await ports.commands.submitEvaluation({
      applicationKey: `EXTERNAL:${id}`,
      evaluatorId: DEMO_EMPLOYMENT_ALI,
      scores: scores(score),
    });
    ids.push(id);
  }
  const [a, b, c] = ids.map((id) => `EXTERNAL:${id}`);
  const hire = async (key: string) => {
    const applicationId = key.split(':')[1];
    for (const stage of ['SCREENING', 'INTERVIEW', 'OFFER'] as const) {
      await ports.commands.advanceApplication({ applicationId, stage });
    }
    return ports.commands.hireApplication({
      applicationId,
      legalEmployerDimensionId: demoDimensionId('UNIV'),
      contractType: 'CDI',
      startDate: '2030-07-01',
    });
  };
  const decide = (retained: string[], waiting: string[] = [], justification?: string) =>
    ports.commands.recordDecision({ offerKey: OFFER, retained, waiting, justification });
  return { ports, a, b, c, hire, decide };
}

describe('recrutement — décision', () => {
  it('demande un motif quand on s’écarte du classement, et respecte les places', async () => {
    const { a, b, decide } = await setup();
    await expect(decide([a, b])).rejects.toThrow(/Pas plus de 1/);
    await expect(decide([b], [a])).rejects.toThrow(/motivez/);
    await expect(decide([b], [], 'Entretien décisif')).resolves.toMatchObject({ retained: [b] });
    await expect(decide([a])).rejects.toThrow(/déjà prise/);
  });

  it('n’embauche que les retenus et fait remonter la liste d’attente', async () => {
    const { ports, a, b, c, hire, decide } = await setup();
    await decide([a], [b, c]);
    await expect(hire(b)).rejects.toThrow(/pas été retenue/);
    await ports.commands.advanceApplication({ applicationId: a.split(':')[1], stage: 'WITHDRAWN' });
    // Le désistement fait remonter B ; C reste en attente.
    await expect(hire(c)).rejects.toThrow(/pas été retenue/);
    await expect(
      ports.commands.hireApplication({
        applicationId: b.split(':')[1],
        legalEmployerDimensionId: demoDimensionId('UNIV'),
        contractType: 'CDI',
        startDate: '2030-07-01',
      }),
    ).resolves.toBeDefined();
  });

  it('s’annule avec un motif tant que personne n’est engagé', async () => {
    const { ports, a, b, hire, decide } = await setup();
    await decide([a]);
    const revoke = (reason: string) => ports.commands.revokeDecision({ offerKey: OFFER, reason });
    await expect(revoke('')).rejects.toThrow(/motive/);
    await expect(revoke('Vice de forme')).resolves.toMatchObject({ revoked: { reason: 'Vice de forme' } });
    await decide([a], [b]);
    await hire(a);
    await expect(revoke('Trop tard')).rejects.toThrow(/engagée/);
  });

  it('réserve l’évaluation aux membres non récusés et retire les notes d’un récusé', async () => {
    const { ports, a } = await setup();
    await ports.commands.setCommittee({
      offerKey: OFFER,
      memberIds: [DEMO_EMPLOYMENT_MME_N, DEMO_EMPLOYMENT_ALI],
      chairId: DEMO_EMPLOYMENT_MME_N,
    });
    await ports.commands.recuseMember({ offerKey: OFFER, memberId: DEMO_EMPLOYMENT_ALI, reason: 'Lien familial' });
    expect((await ports.commands.getEvaluationBoard()).scorecards).toHaveLength(0);
    await expect(
      ports.commands.submitEvaluation({ applicationKey: a, evaluatorId: DEMO_EMPLOYMENT_ALI, scores: scores(10) }),
    ).rejects.toThrow(/commission/);
  });
});
