/** @category RequestForm */
import React from 'react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RequestForm } from './request-form.component';

// Radix Select dépend de ces APIs absentes de happy-dom.
beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.hasPointerCapture = vi.fn(() => false);
  Element.prototype.setPointerCapture = vi.fn();
  Element.prototype.releasePointerCapture = vi.fn();
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});
import {
  computeComputedValues,
  evaluateCondition,
  isEmptyValue,
  resolveFieldState,
  validateFieldValue,
} from './request-form.engine';
import type {
  RequestFormContext,
  RequestFormField,
  RequestFormSchema,
  RequestFormValues,
} from './request-form.types';

const ctx = (values: RequestFormValues = {}, extra: Partial<RequestFormContext> = {}): RequestFormContext => ({
  values,
  now: new Date('2026-01-15T10:00:00Z'),
  ...extra,
});

describe('request-form engine — conditions', () => {
  it('évalue les opérateurs déclaratifs', () => {
    const values = { type: 'leave', count: 3, tags: ['a', 'b'] };
    const c = ctx(values);
    expect(evaluateCondition({ field: 'type', op: 'eq', value: 'leave' }, values, c)).toBe(true);
    expect(evaluateCondition({ field: 'type', op: 'neq', value: 'leave' }, values, c)).toBe(false);
    expect(evaluateCondition({ field: 'type', op: 'in', value: ['leave', 'absence'] }, values, c)).toBe(true);
    expect(evaluateCondition({ field: 'count', op: 'gt', value: 2 }, values, c)).toBe(true);
    expect(evaluateCondition({ field: 'count', op: 'lte', value: 3 }, values, c)).toBe(true);
    expect(evaluateCondition({ field: 'tags', op: 'contains', value: 'a' }, values, c)).toBe(true);
    expect(evaluateCondition({ field: 'missing', op: 'empty' }, values, c)).toBe(true);
    expect(evaluateCondition({ field: 'type', op: 'matches', value: { source: '^lea' } }, values, c)).toBe(true);
  });

  it('combine all / any / not', () => {
    const values = { a: 'x', b: 5 };
    const c = ctx(values);
    expect(
      evaluateCondition({ all: [{ field: 'a', op: 'eq', value: 'x' }, { field: 'b', op: 'gt', value: 1 }] }, values, c),
    ).toBe(true);
    expect(
      evaluateCondition({ any: [{ field: 'a', op: 'eq', value: 'y' }, { field: 'b', op: 'gt', value: 1 }] }, values, c),
    ).toBe(true);
    expect(evaluateCondition({ not: { field: 'a', op: 'eq', value: 'x' } }, values, c)).toBe(false);
    expect(evaluateCondition((v) => v.a === 'x', values, c)).toBe(true);
  });

  it('isEmptyValue couvre les formes vides', () => {
    expect(isEmptyValue('')).toBe(true);
    expect(isEmptyValue('  ')).toBe(true);
    expect(isEmptyValue([])).toBe(true);
    expect(isEmptyValue(null)).toBe(true);
    expect(isEmptyValue(false)).toBe(false);
    expect(isEmptyValue(0)).toBe(false);
  });
});

describe('request-form engine — niveaux', () => {
  const field = (over: Partial<RequestFormField>): RequestFormField => ({
    key: 'f',
    label: 'Champ',
    ...over,
  });

  it('M : toujours visible et requis', () => {
    const f = field({ level: 'M' });
    const state = resolveFieldState(f, {}, ctx(), {});
    expect(state.visible).toBe(true);
    expect(state.required).toBe(true);
    expect(state.editable).toBe(true);
  });

  it('C : requis seulement quand requiredWhen est vrai', () => {
    const f = field({
      level: 'C',
      requiredWhen: { field: 'kind', op: 'eq', value: 'medical' },
    });
    expect(resolveFieldState(f, { kind: 'medical' }, ctx({ kind: 'medical' }), {}).required).toBe(true);
    expect(resolveFieldState(f, { kind: 'other' }, ctx({ kind: 'other' }), {}).required).toBe(false);
  });

  it('C sans requiredWhen : requis quand visible', () => {
    const f = field({ level: 'C' });
    expect(resolveFieldState(f, {}, ctx(), {}).required).toBe(true);
  });

  it('O : visible, jamais requis', () => {
    const f = field({ level: 'O' });
    const state = resolveFieldState(f, {}, ctx(), {});
    expect(state.visible).toBe(true);
    expect(state.required).toBe(false);
  });

  it('R et X : jamais visibles ni éditables', () => {
    for (const level of ['R', 'X'] as const) {
      const state = resolveFieldState(field({ level }), {}, ctx(), {});
      expect(state.visible).toBe(false);
      expect(state.editable).toBe(false);
    }
  });

  it('visibleWhen masque le champ', () => {
    const f = field({ visibleWhen: { field: 'kind', op: 'eq', value: 'leave' } });
    expect(resolveFieldState(f, { kind: 'leave' }, ctx({ kind: 'leave' }), {}).visible).toBe(true);
    expect(resolveFieldState(f, { kind: 'absence' }, ctx({ kind: 'absence' }), {}).visible).toBe(false);
  });

  it('A et D : affichés mais non éditables', () => {
    const a = field({ key: 'mail', level: 'A', auto: 'requester.email' });
    const d = field({ key: 'jours', level: 'D', derive: (c) => `nb:${c.values.start}` });
    const values = { start: '2026-02-01' };
    const context = ctx(values, { requester: { email: 'a@b.c' } });
    const computed = computeComputedValues([a, d], values, context);
    const stateA = resolveFieldState(a, values, context, computed);
    const stateD = resolveFieldState(d, values, context, computed);
    expect(stateA.value).toBe('a@b.c');
    expect(stateD.value).toBe('nb:2026-02-01');
    expect(stateA.editable).toBe(false);
    expect(stateD.editable).toBe(false);
  });

  it('D voit les valeurs calculées en amont dans l’ordre du schéma', () => {
    const fields = [
      field({ key: 'a', level: 'D', derive: () => 2 }),
      field({ key: 'b', level: 'D', derive: (c) => Number(c.values.a) * 10 }),
    ];
    const computed = computeComputedValues(fields, {}, ctx());
    expect(computed.b).toBe(20);
  });

  it('options peut être une fonction du contexte', () => {
    const f = field({
      type: 'select',
      options: (c) =>
        c.values.kind === 'medical'
          ? [{ value: 'certif', label: 'Certificat médical' }]
          : [{ value: 'lettre', label: 'Lettre explicative' }],
    });
    const state = resolveFieldState(f, { kind: 'medical' }, ctx({ kind: 'medical' }), {});
    expect(state.options[0].value).toBe('certif');
  });
});

describe('request-form engine — validation', () => {
  const field = (over: Partial<RequestFormField>): RequestFormField => ({ key: 'f', label: 'F', ...over });

  it('obligatoire → message requis', () => {
    const f = field({ level: 'M' });
    expect(validateFieldValue(f, '', {}, ctx(), true)).toBeTruthy();
    expect(validateFieldValue(f, 'ok', {}, ctx(), true)).toBeNull();
  });

  it('pattern + minLength + validate métier', () => {
    const f = field({
      validation: {
        minLength: 3,
        pattern: { source: '^[A-Z]' },
        validate: (v) => (v === 'Forbidden' ? 'Valeur interdite' : null),
      },
    });
    expect(validateFieldValue(f, 'ab', {}, ctx(), false)).toMatch(/Minimum/);
    expect(validateFieldValue(f, 'abc', {}, ctx(), false)).toMatch(/invalide/i);
    expect(validateFieldValue(f, 'Abc', {}, ctx(), false)).toBeNull();
    expect(validateFieldValue(f, 'Forbidden', {}, ctx(), false)).toBe('Valeur interdite');
  });
});

// ---------------------------------------------------------------------------
//  Composant
// ---------------------------------------------------------------------------

const leaveSchema: RequestFormSchema = {
  id: 'schema-leave',
  type: 'leave',
  title: 'Demande de congé',
  sections: [
    {
      id: 'identification',
      title: 'Identification de la demande',
      level: 'M',
      fields: [
        {
          key: 'leaveType',
          label: 'Type de congé',
          type: 'select',
          level: 'M',
          options: [
            { value: 'annual', label: 'Congé annuel' },
            { value: 'medical', label: 'Congé maladie' },
          ],
        },
        { key: 'object', label: 'Objet', level: 'M', span: 2 },
      ],
    },
    {
      id: 'details',
      title: 'Détails',
      fields: [
        {
          key: 'startDate',
          label: 'Date de début',
          type: 'date',
          level: 'M',
          visibleWhen: { field: 'leaveType', op: 'eq', value: 'annual' },
        },
        {
          key: 'days',
          label: 'Nombre de jours',
          level: 'D',
          derive: (c) => (c.values.startDate ? 'calculé' : '—'),
        },
        {
          key: 'medicalCert',
          label: 'Certificat médical',
          type: 'file',
          level: 'C',
          requiredWhen: { field: 'leaveType', op: 'eq', value: 'medical' },
          visibleWhen: { field: 'leaveType', op: 'eq', value: 'medical' },
        },
        {
          key: 'comment',
          label: 'Commentaire',
          type: 'textarea',
          level: 'O',
        },
        { key: 'rhNote', label: 'Note RH', level: 'R' },
      ],
    },
    {
      id: 'declaration',
      title: 'Déclarations',
      fields: [
        {
          key: 'declaration',
          label: 'J’atteste l’exactitude des informations',
          type: 'checkbox',
          level: 'M',
        },
      ],
    },
  ],
};

const requester = {
  fullName: 'Nadia Mensah',
  matricule: 'RH-0001',
  email: 'nadia.mensah@example.invalid',
  jobTitle: 'Enseignante-chercheure',
  department: 'Informatique',
  establishment: 'Université',
};

describe('RequestForm', () => {
  it('affiche les sections, les champs et les badges de niveau', () => {
    render(<RequestForm schema={leaveSchema} requester={requester} />);
    expect(screen.getByText('Demande de congé')).toBeInTheDocument();
    expect(screen.getByText('Type de congé')).toBeInTheDocument();
    expect(screen.getByText('Objet')).toBeInTheDocument();
    expect(screen.getByText('Nadia Mensah')).toBeInTheDocument();
    // Les champs R/X ne sont jamais rendus.
    expect(screen.queryByText('Note RH')).not.toBeInTheDocument();
    // Commentaire optionnel affiché.
    expect(screen.getByText('Commentaire')).toBeInTheDocument();
  });

  it('réagit aux choix : congé maladie → certificat requis et visible, dates masquées', async () => {
    const user = userEvent.setup();
    render(<RequestForm schema={leaveSchema} requester={requester} />);

    // Date de début masquée tant que le type n’est pas choisi.
    expect(screen.queryByLabelText(/date de début/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: 'Congé maladie' }));

    expect(await screen.findByText('Certificat médical')).toBeInTheDocument();
    expect(screen.queryByLabelText(/date de début/i)).not.toBeInTheDocument();
  });

  it('bloque la soumission si des champs obligatoires manquent', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<RequestForm schema={leaveSchema} requester={requester} submit={{ onSubmit }} />);

    await user.click(screen.getByRole('button', { name: /soumettre/i }));
    await waitFor(() => expect(onSubmit).not.toHaveBeenCalled());
    expect(await screen.findByText(/contient des erreurs/i)).toBeInTheDocument();
  });

  it('soumet le payload complet après validation', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue({ ok: true });
    const navigate = vi.fn();
    render(
      <RequestForm
        schema={leaveSchema}
        requester={requester}
        submit={{ onSubmit, successUrl: '/demandes/merci' }}
        navigate={navigate}
      />,
    );

    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: 'Congé annuel' }));
    await user.type(screen.getByLabelText(/objet/i), 'Vacances familiales');
    await user.type(screen.getByLabelText(/date de début/i), '2026-03-02');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /soumettre/i }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const payload = onSubmit.mock.calls[0][0];
    expect(payload.type).toBe('leave');
    expect(payload.reference).toMatch(/^RF-LEAVE-/);
    expect(payload.values.leaveType).toBe('annual');
    expect(payload.values.object).toBe('Vacances familiales');
    expect(payload.values.days).toBe('calculé');
    expect(payload.values.declaration).toBe(true);
    expect(payload.requester?.email).toBe('nadia.mensah@example.invalid');
    expect(navigate).toHaveBeenCalledWith('/demandes/merci');
  });
});
