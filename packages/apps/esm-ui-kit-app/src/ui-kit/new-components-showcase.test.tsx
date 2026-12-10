import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { SoundsShowcase, SelectionsShowcase } from './new-components-showcase.component';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (_key: string, fallback: string) => fallback }),
}));

// icons.js (tiré par selections) importe esm-react-utils, qui tire à son tour esm-offline →
// workbox-window (CJS). Seul RenderIfValueIsTruthy est utilisé : remplacé par un stub.
vi.mock('@egen-civitas/esm-react-utils', () => ({
  RenderIfValueIsTruthy: ({ value, children }: { value: unknown; children: React.ReactNode }) =>
    value ? <>{children}</> : null,
}));

// Le barrel `@egen-civitas/ui-kit/internal` tire l'ensemble du registry (workbench, single-spa…).
// On charge donc directement le module testé depuis le dist du package
// (selections : react / motion uniquement) ; le reste passe par le mock.
vi.mock('@egen-civitas/ui-kit/internal', async () => {
  const selections = await import('@egen-civitas/ui-kit/registry/new-york-v4/forms/selections/index');
  return {
    ...selections,
    // Audio : non exécutable sous happy-dom, remplacé par des stubs.
    playXboxSound: () => undefined,
    toggleXboxAudio: () => true,
    isXboxAudioMuted: () => false,
  };
});

describe('vitrine des nouveaux composants', () => {
  it('rend les sélections (MorphSelect, Autocomplete, Combobox) avec toutes leurs variantes', () => {
    render(<SelectionsShowcase />);
    expect(screen.getByRole('heading', { name: 'MorphSelect' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Autocomplete' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Combobox' })).toBeInTheDocument();
    expect(screen.getByText('Recherche côté serveur (filterFn=false)')).toBeInTheDocument();
  });

  it("rend la section des sons d'interface et bascule le mode muet", () => {
    render(<SoundsShowcase />);
    expect(screen.getByRole('heading', { name: 'playXboxSound' })).toBeInTheDocument();
    expect(screen.getAllByRole('button').length).toBeGreaterThan(1);
    fireEvent.click(screen.getByRole('button', { name: /Son (actif|coupé)/ }));
    expect(screen.getByRole('button', { name: /Son coupé/ })).toBeInTheDocument();
  });
});
