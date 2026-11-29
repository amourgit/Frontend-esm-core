import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import type { UiKitComponentEntry } from './types';
import ComponentCard from './component-card.component';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (_key: string, fallback: string) => fallback }),
}));

const Demo: React.FC<Record<string, unknown>> = ({ label = 'défaut' }) => <p>rendu:{String(label)}</p>;

const entry: UiKitComponentEntry = {
  name: 'demo-comp',
  category: 'test',
  description: 'Composant de test',
  component: Demo,
  defaultProps: { label: 'base' },
  variants: [{ name: 'variante A', props: { label: 'A' } }],
  usage: '<Demo label="x" />',
  propsDoc: [{ name: 'label', type: 'string', description: 'Libellé', defaultValue: 'base' }],
};

describe('ComponentCard', () => {
  it('affiche nom, catégorie, description, doc et rendu principal', () => {
    render(<ComponentCard entry={entry} />);
    expect(screen.getByRole('heading', { name: /demo-comp/ })).toBeInTheDocument();
    expect(screen.getByText('test /')).toBeInTheDocument();
    expect(screen.getByText('Composant de test')).toBeInTheDocument();
    expect(screen.getByText('<Demo label="x" />')).toBeInTheDocument();
    expect(screen.getByText('Libellé')).toBeInTheDocument();
    expect(screen.getAllByText('rendu:base').length).toBeGreaterThanOrEqual(1);
  });

  it('rend les variantes nommées', () => {
    render(<ComponentCard entry={entry} />);
    expect(screen.getByText('variante A')).toBeInTheDocument();
    expect(screen.getByText('rendu:A')).toBeInTheDocument();
  });

  it('l’atelier JSON applique une nouvelle configuration à chaud', () => {
    render(<ComponentCard entry={entry} />);
    const output = screen.getByTestId('kit-playground-output');
    expect(output).toHaveTextContent('rendu:base');

    const textarea = screen.getByLabelText('Props JSON du composant');
    fireEvent.change(textarea, { target: { value: '{"label":"custom"}' } });
    fireEvent.click(screen.getByRole('button', { name: 'Appliquer' }));
    expect(output).toHaveTextContent('rendu:custom');
  });

  it('signale un JSON invalide et bloque l’application', () => {
    render(<ComponentCard entry={entry} />);
    const textarea = screen.getByLabelText('Props JSON du composant');
    fireEvent.change(textarea, { target: { value: '{oops' } });
    expect(screen.getByText('JSON invalide.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Appliquer' })).toBeDisabled();
  });

  it('réinitialise les props par défaut', () => {
    render(<ComponentCard entry={entry} />);
    const output = screen.getByTestId('kit-playground-output');
    fireEvent.change(screen.getByLabelText('Props JSON du composant'), { target: { value: '{"label":"x"}' } });
    fireEvent.click(screen.getByRole('button', { name: 'Appliquer' }));
    expect(output).toHaveTextContent('rendu:x');
    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser' }));
    expect(output).toHaveTextContent('rendu:base');
  });
});
