import { describe, expect, it } from 'vitest';
import { createDemoRhPorts } from './index';
import { demoDimensionId } from './seed';

const START = '2030-07-01';
const employer = demoDimensionId('UNIV');

function createPorts() {
  return createDemoRhPorts({ persist: false, latencyMs: 0, defaultRole: 'hr-manager' });
}

type Ports = ReturnType<typeof createPorts>;

/** Candidature arrivée à l'étape OFFER sur l'offre de démonstration. */
async function offered(ports: Ports, extra: { email?: string; personId?: string } = {}) {
  const { id } = await ports.commands.createApplication({
    openingId: 'opening-ens-info',
    firstName: 'Test',
    lastName: 'Recrue',
    ...extra,
  });
  for (const stage of ['SCREENING', 'INTERVIEW', 'OFFER'] as const) {
    await ports.commands.advanceApplication({ applicationId: id, stage });
  }
  return id;
}

const hire = (ports: Ports, applicationId: string, extra = {}) =>
  ports.commands.hireApplication({
    applicationId,
    legalEmployerDimensionId: employer,
    contractType: 'CDI',
    startDate: START,
    ...extra,
  });

describe('recrutement — embauche', () => {
  it('affecte la recrue au poste de l’offre', async () => {
    const ports = createPorts();
    const { employment } = await hire(ports, await offered(ports));
    const assignments = await ports.repositories.assignments.listByEmployment(employment.id);
    expect(assignments).toMatchObject([
      { positionId: 'position-enseignant-fil-gl', kind: 'primary', startDate: START, fte: 1, status: 'PLANNED' },
    ]);
  });

  it('n’écrit rien si l’affectation est refusée', async () => {
    const ports = createPorts();
    const id = await offered(ports);
    const before = await ports.repositories.employments.list({ pageSize: 500 });
    await expect(hire(ports, id, { fte: 3 })).rejects.toThrow();
    expect((await ports.repositories.employments.list({ pageSize: 500 })).total).toBe(before.total);
    expect((await ports.repositories.applications.get(id)).stage).toBe('OFFER');
  });

  it('exige un terme, ou son motif, pour un contrat à durée limitée', async () => {
    const ports = createPorts();
    const id = await offered(ports);
    await expect(hire(ports, id, { contractType: 'CDD' })).rejects.toThrow(/terme/);
    await expect(hire(ports, id, { contractType: 'CDD', endDate: '2033-07-01' })).rejects.toThrow(/24 mois/);
    await expect(hire(ports, id, { endDate: '2031-07-01' })).rejects.toThrow(/CDI/);
    const { employment } = await hire(ports, id, { contractType: 'CDD', endDate: '2031-06-30' });
    expect(employment.endDate).toBe('2031-06-30');
  });

  it('accepte un terme incertain motivé', async () => {
    const ports = createPorts();
    const { employment } = await hire(ports, await offered(ports), {
      contractType: 'CDD',
      termReason: 'Remplacement d’un salarié absent',
    });
    expect(employment.endDate).toBeNull();
    expect(employment.metadata?.termReason).toBe('Remplacement d’un salarié absent');
  });

  it('renvoie vers la mobilité un employé du même employeur', async () => {
    const ports = createPorts();
    const { items } = await ports.repositories.employments.list({ pageSize: 500 });
    const current = items.find((item) => item.status === 'ACTIVE' && item.legalEmployerDimensionId === employer)!;
    const id = await offered(ports, { personId: current.personId });
    await expect(hire(ports, id)).rejects.toThrow(/mobilité/);
  });

  it('ne double pas les tâches quand un modèle d’intégration est automatique', async () => {
    const ports = createPorts();
    await ports.commands.createJourneyTemplate({
      name: 'Accueil',
      kind: 'ONBOARDING',
      automatic: true,
      tasks: [{ title: 'Badge', offsetDays: 0 }],
    });
    const { employment } = await hire(ports, await offered(ports));
    const tasks = await ports.repositories.journeyTasks.listByEmployment(employment.id);
    expect(tasks.map((task) => task.title)).toEqual(['Badge']);
  });
});

describe('recrutement — offres et candidatures', () => {
  it('refuse deux candidatures de la même personne sur une offre', async () => {
    const ports = createPorts();
    const input = { openingId: 'opening-ens-info', firstName: 'A', lastName: 'B', email: 'ab@example.invalid' };
    await ports.commands.createApplication(input);
    await expect(ports.commands.createApplication({ ...input, email: 'AB@example.invalid' })).rejects.toThrow(/déjà/);
  });

  it('encadre les changements de statut d’une offre', async () => {
    const ports = createPorts();
    const id = await offered(ports);
    await hire(ports, id);
    const openingId = 'opening-ens-info';
    await expect(ports.commands.updateOpening({ openingId, status: 'OPEN' })).rejects.toThrow();
    await ports.commands.updateOpening({ openingId, openings: 2, status: 'OPEN' });
    await expect(ports.commands.updateOpening({ openingId, openings: 0 })).rejects.toThrow();
    await ports.commands.updateOpening({ openingId, status: 'CANCELLED' });
    await expect(ports.commands.updateOpening({ openingId, status: 'OPEN' })).rejects.toThrow();
  });
});
