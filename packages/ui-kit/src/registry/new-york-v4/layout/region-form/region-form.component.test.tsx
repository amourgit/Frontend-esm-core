/* eslint-disable testing-library/no-container, testing-library/no-node-access --
   le contrat vérifié est l'arbre de régions (data-region-id / data-element-id), pas du texte accessible. */
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { configureRegionSystem, memoryRegionPersistence } from '@egen-civitas/esm-regions';
import { RegionCardsProvider } from '../region-card';
import { RegionForm } from './region-form.component';
import { RegionPanel } from '../region-panel';

const system = configureRegionSystem({ persistence: memoryRegionPersistence() });

afterEach(() => document.body.replaceChildren());

const form = (onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())) => (
  <RegionCardsProvider>
    <RegionForm
      id="profil"
      title="Profil"
      onSubmit={onSubmit}
      sections={[
        {
          id: 'identite',
          title: 'Identité',
          fields: [
            { id: 'profil.nom', content: <input aria-label="nom" /> },
            { id: 'profil.prenom', content: <input aria-label="prénom" /> },
          ],
        },
        { id: 'contact', title: 'Contact', fields: [{ id: 'profil.email', content: <input aria-label="email" /> }] },
      ]}
      actions={[
        {
          id: 'profil.envoyer',
          content: (formId) => (
            <button type="submit" form={formId}>
              Envoyer
            </button>
          ),
        },
      ]}
    />
  </RegionCardsProvider>
);

describe('RegionForm', () => {
  it('range chaque champ dans sa section et le bouton dans la zone d’actions', async () => {
    const { container } = render(form());
    await waitFor(() => expect(container.querySelector('[data-region-id="profil.actions"]')).toBeInTheDocument());
    expect(
      container.querySelector('[data-region-id="profil.identite"] [data-element-id="profil.nom"]'),
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-region-id="profil.contact"] [data-element-id="profil.email"]'),
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-region-id="profil.actions"] [data-element-id="profil.envoyer"]'),
    ).toBeInTheDocument();
  });

  it('le bouton lié par `form` envoie le formulaire', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(form(onSubmit));
    fireEvent.click(await screen.findByRole('button', { name: 'Envoyer' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('un champ se réordonne dans sa section mais ne passe pas dans une autre, ni le bouton dans un champ', async () => {
    const { container } = render(form());
    await waitFor(() => expect(container.querySelector('[data-region-id="profil.actions"]')).toBeInTheDocument());
    await system.setContext({ user: 'u1' });
    await system.edit('user');
    expect(system.execute({ type: 'move', kind: 'element', id: 'profil.nom', parent: 'profil.contact' })).toEqual({
      ok: false,
      error: 'BLOCKED',
    });
    expect(system.execute({ type: 'move', kind: 'element', id: 'profil.envoyer', parent: 'profil.identite' })).toEqual({
      ok: false,
      error: 'BLOCKED',
    });
    expect(
      system.execute({ type: 'move', kind: 'element', id: 'profil.nom', parent: 'profil.identite', index: 1 }),
    ).toMatchObject({
      ok: true,
    });
  });
});

describe('RegionPanel', () => {
  it('range en-tête, corps et pied dans des régions, le pied étant un bloc', async () => {
    const { container } = render(
      <RegionCardsProvider>
        <RegionPanel id="aide" title="Aide" actions={[{ id: 'aide.fermer', content: <button>Fermer</button> }]}>
          <p>texte</p>
        </RegionPanel>
      </RegionCardsProvider>,
    );
    await waitFor(() => expect(container.querySelector('[data-region-id="aide.pied"]')).toBeInTheDocument());
    expect(
      container.querySelector('[data-region-id="aide.entete"] [data-element-id="aide.titre"]'),
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-region-id="aide.corps"] [data-element-id="aide.contenu"]'),
    ).toBeInTheDocument();
    await system.setContext({ user: 'u1' });
    await system.edit('user');
    expect(system.execute({ type: 'move', kind: 'element', id: 'aide.fermer', parent: 'aide.corps' })).toEqual({
      ok: false,
      error: 'BLOCKED',
    });
  });
});
