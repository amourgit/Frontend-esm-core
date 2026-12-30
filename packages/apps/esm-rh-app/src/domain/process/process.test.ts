import { describe, expect, it } from 'vitest';
import { assertValidDefinition, selectDefinition, type ActivityDef, type ProcessDefinition } from './definition';
import { canPass, gateFindings, recordResult, startInstance, waiveActivity } from './instance';
import { evaluateRules, blockingFindings } from './rules';
import { canDecide } from './steps';

const TODAY = '2027-01-10';

const activity = (id: string, extra: Partial<ActivityDef> = {}): ActivityDef => ({
  id,
  label: id,
  kind: 'TASK',
  owner: { type: 'ROLE', role: 'hr' },
  gate: 'hire',
  severity: 'BLOCKING',
  origin: 'ORGANIZATION',
  ...extra,
});

const external = (id: string, extra: Partial<ActivityDef> = {}) =>
  activity(id, { kind: 'EXTERNAL', owner: { type: 'SERVICE', service: id }, ...extra });

const definition = (activities: ActivityDef[], extra: Partial<ProcessDefinition> = {}): ProcessDefinition => ({
  key: 'recruitment',
  name: 'Recrutement',
  version: 1,
  dimensionId: null,
  active: true,
  gates: [
    { id: 'open', label: 'Ouverture' },
    { id: 'hire', label: 'Embauche' },
  ],
  activities,
  ...extra,
});

describe('processus — portes et activités', () => {
  const process = definition([
    external('publication', { gate: 'open' }),
    external('medical', { origin: 'LEGAL' }),
    external('references', { severity: 'WARNING' }),
    external('statistics', { gate: 'open', severity: 'INFO' }),
    activity('permit', { origin: 'LEGAL', when: [{ fact: 'nationality', in: ['FOREIGN'] }] }),
  ]);
  const start = () => startInstance(process, { nationality: 'NATIONAL' }, TODAY);

  it('ne bloque que la porte concernée et les suivantes', () => {
    const instance = start();
    expect(gateFindings(instance, 'open').map((f) => f.activityId)).toEqual(['publication']);
    const published = recordResult(instance, { activityId: 'publication', succeeded: true, by: null, on: TODAY });
    expect(canPass(published, 'open')).toBe(true);
    expect(canPass(published, 'hire')).toBe(false);
  });

  it('écarte une activité dont la condition est fausse', () => {
    expect(start().activities.map((a) => a.activityId)).not.toContain('permit');
    expect(startInstance(process, { nationality: 'FOREIGN' }, TODAY).activities).toHaveLength(5);
  });

  it('laisse passer sur un avertissement mais le signale', () => {
    let instance = start();
    for (const activityId of ['publication', 'medical']) {
      instance = recordResult(instance, { activityId, succeeded: true, by: null, on: TODAY });
    }
    expect(canPass(instance, 'hire')).toBe(true);
    expect(gateFindings(instance, 'hire')).toMatchObject([{ activityId: 'references', severity: 'WARNING' }]);
  });

  it('exige un justificatif pour une saisie manuelle et refuse de lever le légal', () => {
    const instance = start();
    expect(() => recordResult(instance, { activityId: 'medical', succeeded: true, by: 'rh-1', on: TODAY })).toThrow(
      /justificatif/,
    );
    expect(() => waiveActivity(instance, { activityId: 'medical', by: 'rh-1', on: TODAY, reason: 'x' })).toThrow(
      /légale/,
    );
    const waived = waiveActivity(instance, { activityId: 'publication', by: 'rh-1', on: TODAY, reason: 'interne' });
    expect(canPass(waived, 'open')).toBe(true);
  });

  it('garde un échec bloquant puis accepte la reprise', () => {
    const failed = recordResult(start(), { activityId: 'publication', succeeded: false, by: null, on: TODAY });
    expect(canPass(failed, 'open')).toBe(false);
    const retried = recordResult(failed, { activityId: 'publication', succeeded: true, by: null, on: TODAY });
    expect(canPass(retried, 'open')).toBe(true);
  });

  it('ouvre une activité, et son échéance, quand ses dépendances sont levées', () => {
    const chained = definition([activity('offer'), activity('sign', { dependsOn: ['offer'], slaDays: 5 })]);
    const instance = startInstance(chained, {}, TODAY);
    expect(() => recordResult(instance, { activityId: 'sign', succeeded: true, by: 'rh', on: TODAY })).toThrow(
      /attend/,
    );
    const next = recordResult(instance, { activityId: 'offer', succeeded: true, by: 'rh', on: '2027-01-12' });
    expect(next.activities[1]).toMatchObject({ readyOn: '2027-01-12', dueDate: '2027-01-17' });
  });

  it('fige la définition dans le dossier', () => {
    const source = definition([activity('offer')]);
    const instance = startInstance(source, {}, TODAY);
    source.activities[0].severity = 'WARNING';
    expect(canPass(instance, 'hire')).toBe(false);
  });
});

describe('processus — définitions', () => {
  it.each([
    ['porte inconnue', [activity('a', { gate: 'x' })], /Porte/],
    ['boucle', [activity('a', { dependsOn: ['b'] }), activity('b', { dependsOn: ['a'] })], /boucle/],
    ['porte ultérieure', [activity('a', { gate: 'open', dependsOn: ['b'] }), activity('b')], /ultérieure/],
    ['service sans activité externe', [activity('a', { kind: 'EXTERNAL' })], /service/],
    ['légal en simple information', [activity('a', { origin: 'LEGAL', severity: 'INFO' })], /légale/],
  ])('refuse : %s', (_, activities, message) => {
    expect(() => assertValidDefinition(definition(activities))).toThrow(message);
  });

  it('retient la Dimension la plus proche puis la dernière version', () => {
    const all = [
      definition([], { version: 1 }),
      definition([], { version: 2 }),
      definition([], { dimensionId: 'faculty', version: 1 }),
      definition([], { dimensionId: 'department', active: false }),
    ];
    expect(selectDefinition(all, 'recruitment', ['department', 'faculty'])?.dimensionId).toBe('faculty');
    expect(selectDefinition(all, 'recruitment', ['other'])?.version).toBe(2);
  });
});

describe('processus — règles et acteurs', () => {
  it('évalue les règles réglées et diffère certaines d’entre elles', () => {
    const findings = evaluateRules(
      [
        { rule: 'MIN', severity: 'BLOCKING', value: 2 },
        { rule: 'DOCS', severity: 'BLOCKING' },
      ],
      { MIN: (n) => `moins de ${n}`, DOCS: () => 'pièces' },
    );
    expect(blockingFindings(findings, ['DOCS']).map((f) => f.message)).toEqual(['moins de 2']);
  });

  it('interdit de décider de son propre dossier', () => {
    const step = { kind: 'APPROVAL', subject: 'a', requestedBy: 'b', approver: null, ownConsent: false } as const;
    expect([canDecide(step, 'a'), canDecide(step, 'b'), canDecide(step, 'c')]).toEqual([false, false, true]);
  });
});
