import { describe, expect, it } from 'vitest';
import { createDemoRhPorts } from './index';
import { DEMO_EMPLOYMENT_ALI, DEMO_EMPLOYMENT_MME_N } from './seed';
import { ranking } from '../../domain/recrutement/evaluation';
import { recruitmentApplications } from '../../domain/recrutement/trunk';

const OFFER = 'EXTERNAL:opening-ens-info';
const scores = (value: number) => ({ skills: value, experience: value, behaviour: value, motivation: value });

async function setup() {
  const ports = createDemoRhPorts({ persist: false, latencyMs: 0, defaultRole: 'hr-responsible' });
  const apply = async (firstName: string) =>
    `EXTERNAL:${(await ports.commands.createApplication({ openingId: 'opening-ens-info', firstName, lastName: 'T' })).id}`;
  return { ports, first: await apply('A'), second: await apply('B') };
}

describe('recrutement — évaluation', () => {
  it('pondère, moyenne les évaluateurs et classe', async () => {
    const { ports, first, second } = await setup();
    const submit = (applicationKey: string, evaluatorId: string, value: Record<string, number>) =>
      ports.commands.submitEvaluation({ applicationKey, evaluatorId, scores: value });
    await submit(first, DEMO_EMPLOYMENT_ALI, scores(10));
    await submit(second, DEMO_EMPLOYMENT_ALI, { ...scores(12), skills: 20 });
    await submit(second, DEMO_EMPLOYMENT_MME_N, scores(10));
    // Une nouvelle saisie remplace la précédente.
    await submit(first, DEMO_EMPLOYMENT_ALI, scores(11));

    const board = await ports.commands.getEvaluationBoard();
    expect(board.scorecards).toHaveLength(3);
    const openings = (await ports.repositories.openings.list({ pageSize: 100 })).items;
    const applications = recruitmentApplications({
      openings,
      applications: (await ports.repositories.applications.list({ pageSize: 100 })).items,
      postings: [],
      candidacies: [],
      movements: [],
      today: '2027-01-01',
    });
    expect(
      ranking(board.offerGrids[0], applications, board.scorecards).map((r) => [r.application.key, r.score, r.rank]),
    ).toEqual([
      [second, 12.5, 1],
      [first, 11, 2],
    ]);
  });

  it('exige toutes les notes, un évaluateur actif et fige la grille après la première', async () => {
    const { ports, first } = await setup();
    const input = { applicationKey: first, evaluatorId: DEMO_EMPLOYMENT_ALI, scores: scores(21) };
    await expect(ports.commands.submitEvaluation(input)).rejects.toThrow(/0 à 20/);
    await expect(ports.commands.submitEvaluation({ ...input, evaluatorId: 'x' })).rejects.toThrow(/active/);
    const grid = await ports.commands.saveEvaluationGrid({
      name: 'Courte',
      criteria: [{ id: 'oral', label: 'Oral', weight: 1 }],
    });
    await ports.commands.setOfferGrid({ offerKey: OFFER, gridId: grid.id });
    await ports.commands.submitEvaluation({ ...input, scores: { oral: 14 } });
    await expect(ports.commands.setOfferGrid({ offerKey: OFFER, gridId: 'grid-default' })).rejects.toThrow(/figée/);
  });

  it('ne note plus une candidature retirée', async () => {
    const { ports, first } = await setup();
    await ports.commands.advanceApplication({ applicationId: first.split(':')[1], stage: 'WITHDRAWN' });
    await expect(
      ports.commands.submitEvaluation({ applicationKey: first, evaluatorId: DEMO_EMPLOYMENT_ALI, scores: scores(10) }),
    ).rejects.toThrow(/ne s’évalue plus/);
  });
});
