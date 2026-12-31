import { describe, expect, it } from 'vitest';
import { createDemoRhPorts } from './index';
import { DEMO_EMPLOYMENT_ALI } from './seed';
import { todayDateOnly } from '../../domain/dates';
import type { ChannelStrategy } from '../../domain/recrutement/needs';

const POSITION = 'position-enseignant-fil-gl';

async function approvedNeed(strategy: ChannelStrategy) {
  const ports = createDemoRhPorts({ persist: false, latencyMs: 0, defaultRole: 'hr-responsible' });
  await ports.commands.updateOpening({ openingId: 'opening-ens-info', status: 'CANCELLED' });
  const { id: needId } = await ports.commands.createRecruitmentNeed({
    positionId: POSITION,
    headcount: 1,
    contractType: 'CDI',
    justification: 'Renfort',
    strategy,
    requestedBy: DEMO_EMPLOYMENT_ALI,
  });
  for (const activityId of ['hr-review', 'budget', 'decision']) {
    await ports.commands.recordNeedActivity({ needId, activityId, succeeded: true, evidence: 'Visa' });
  }
  const config = await ports.repositories.mobility.config();
  const type = config.types.find(
    (t) =>
      t.active && t.effect !== 'NONE' && !t.confidential && (!t.origins.length || t.origins.includes('APPLICATION')),
  )!;
  const appel = (extra = {}) =>
    ports.commands.createPosting({
      needId,
      title: 'Appel',
      positionId: POSITION,
      typeCode: type.code,
      opensOn: todayDateOnly(),
      closesOn: '2099-12-31',
      seats: 1,
      ...extra,
    });
  const offer = () => ports.commands.createOpening({ needId, code: 'OFF-V1', positionId: POSITION });
  return { ports, needId, appel, offer };
}

describe('recrutement — voies d’un besoin', () => {
  it('en interne seul, refuse l’offre externe', async () => {
    const { appel, offer } = await approvedNeed('INTERNAL');
    await expect(offer()).rejects.toThrow(/interne seulement/);
    await expect(appel()).resolves.toMatchObject({ status: 'DRAFT' });
    await expect(appel()).rejects.toThrow(/déjà en cours/);
  });

  it('en externe seul, refuse l’appel', async () => {
    const { appel, offer } = await approvedNeed('EXTERNAL');
    await expect(appel()).rejects.toThrow(/externe seulement/);
    await expect(offer()).resolves.toMatchObject({ openings: 1 });
  });

  it('en parallèle, ouvre les deux sans dépasser les places', async () => {
    const { appel, offer } = await approvedNeed('PARALLEL');
    await expect(appel({ seats: 2 })).rejects.toThrow(/places/);
    await expect(appel()).resolves.toBeDefined();
    await expect(offer()).resolves.toBeDefined();
  });

  it('en interne puis externe, attend la clôture de l’appel', async () => {
    const { ports, needId, appel, offer } = await approvedNeed('INTERNAL_THEN_EXTERNAL');
    await expect(offer()).rejects.toThrow(/clos/);
    const posting = await appel();
    await ports.commands.setPostingStatus({ postingId: posting.id, status: 'OPEN' });
    await expect(offer()).rejects.toThrow(/clos/);
    await expect(ports.commands.cancelRecruitmentNeed(needId)).rejects.toThrow(/appel/);
    await ports.commands.setPostingStatus({ postingId: posting.id, status: 'CLOSED' });
    await expect(offer()).resolves.toBeDefined();
  });

  it('n’ajoute pas de places à une offre issue d’un besoin', async () => {
    const { ports, offer } = await approvedNeed('EXTERNAL');
    const { id } = await offer();
    await expect(ports.commands.updateOpening({ openingId: id, openings: 2 })).rejects.toThrow(/besoin/);
  });
});
