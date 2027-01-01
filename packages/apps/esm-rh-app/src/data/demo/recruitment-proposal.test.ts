import { describe, expect, it } from 'vitest';
import { createDemoRhPorts } from './index';
import { demoDimensionId } from './seed';

async function setup() {
  const ports = createDemoRhPorts({ persist: false, latencyMs: 0, defaultRole: 'hr-responsible' });
  const { id } = await ports.commands.createApplication({
    openingId: 'opening-ens-info',
    firstName: 'P',
    lastName: 'R',
  });
  const send = (extra = {}) =>
    ports.commands.sendProposal({
      applicationKey: `EXTERNAL:${id}`,
      expiresOn: '2099-01-01',
      terms: { contractType: 'CDI', startDate: '2030-07-01', fte: 1 },
      ...extra,
    });
  const hire = (extra = {}) =>
    ports.commands.hireApplication({
      applicationId: id,
      legalEmployerDimensionId: demoDimensionId('UNIV'),
      contractType: 'CDI',
      startDate: '2030-07-01',
      ...extra,
    });
  return { ports, id, send, hire };
}

describe('recrutement — proposition', () => {
  it('attend l’accord prouvé avant d’embaucher, aux conditions acceptées', async () => {
    const { ports, id, send, hire } = await setup();
    const { id: proposalId } = await send();
    expect((await ports.repositories.applications.get(id)).stage).toBe('OFFER');
    await expect(send()).rejects.toThrow(/déjà/);
    await expect(hire()).rejects.toThrow(/acceptée/);
    const answer = { proposalId, accepted: true };
    await expect(ports.commands.answerProposal({ ...answer, evidence: ' ' })).rejects.toThrow(/justificatif/);
    await ports.commands.answerProposal({ ...answer, evidence: 'Lettre signée' });
    await expect(hire({ startDate: '2030-08-01' })).rejects.toThrow(/conditions acceptées/);
    await expect(hire()).resolves.toBeDefined();
  });

  it('un refus clôt la candidature', async () => {
    const { ports, id, send } = await setup();
    const { id: proposalId } = await send();
    await ports.commands.answerProposal({ proposalId, accepted: false, evidence: 'Courriel' });
    expect((await ports.repositories.applications.get(id)).stage).toBe('WITHDRAWN');
  });

  it('contrôle l’échéance et le terme, et permet de retirer pour reproposer', async () => {
    const { ports, send } = await setup();
    await expect(send({ expiresOn: '2000-01-01' })).rejects.toThrow(/échéance/);
    await expect(send({ terms: { contractType: 'CDD', startDate: '2030-07-01', fte: 1 } })).rejects.toThrow(/terme/);
    const { id: proposalId } = await send();
    await ports.commands.withdrawProposal({ proposalId, reason: 'Date à revoir', closeApplication: false });
    await expect(send()).resolves.toBeDefined();
  });
});
