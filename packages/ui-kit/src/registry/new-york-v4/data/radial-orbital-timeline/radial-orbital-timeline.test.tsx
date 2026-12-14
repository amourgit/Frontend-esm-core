import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  orbitalLayouts,
  type OrbitalLayoutName,
  orbitalPresets,
  type OrbitalPresetName,
  RadialOrbitalTimeline,
} from './index';

const items = [
  { id: 'a', title: 'Cadrage', status: 'completed', energy: 100, relatedIds: ['b'], content: 'Détail A' },
  { id: 'b', title: 'Conception', status: 'in-progress', relatedIds: ['a', 'inconnu'], content: 'Détail B' },
  { id: 'c', title: 'Recette', category: 'qa' },
];
const node = (name: string) => screen.getAllByRole('button', { name })[0]!;

describe('RadialOrbitalTimeline', () => {
  it.each(Object.keys(orbitalPresets) as OrbitalPresetName[])('rend et ouvre la variante %s', (variant) => {
    render(<RadialOrbitalTimeline items={items} variant={variant} />);
    fireEvent.click(node('Cadrage'));
    expect(screen.getByText('Détail A')).toBeInTheDocument();
    expect(node('Cadrage')).toHaveAttribute('aria-expanded', 'true');
  });

  it.each(Object.keys(orbitalLayouts) as OrbitalLayoutName[])('la disposition %s reste finie', (name) => {
    for (const count of [1, 2, 9]) {
      for (let i = 0; i < count; i += 1) {
        const point = orbitalLayouts[name].point({ i, count, rotation: 33, radius: 200, ring: 0, rings: 1 });
        expect(Number.isFinite(point.x) && Number.isFinite(point.y)).toBe(true);
      }
      const tracks = orbitalLayouts[name].tracks?.({ count, radius: 200, rings: 2 }) ?? [];
      expect(tracks.join(' ')).not.toMatch(/NaN|Infinity/);
    }
  });

  it('navigue entre éléments liés, ignore un lien inconnu et ferme avec Échap', () => {
    const onSelectedChange = vi.fn();
    render(<RadialOrbitalTimeline items={items} onSelectedChange={onSelectedChange} />);
    fireEvent.click(node('Cadrage'));
    fireEvent.click(screen.getAllByRole('button', { name: 'Conception' }).at(-1)!);
    expect(screen.getByText('Détail B')).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('region'), { key: 'Escape' });
    expect(screen.queryByText('Détail B')).not.toBeInTheDocument();
    expect(onSelectedChange).toHaveBeenLastCalledWith(null, null);
  });

  it('respecte la sélection contrôlée', () => {
    render(<RadialOrbitalTimeline items={items} selectedId="b" />);
    fireEvent.click(node('Recette'));
    expect(screen.getByText('Détail B')).toBeInTheDocument();
  });

  it('accepte statuts, rendus et disposition sur mesure', () => {
    render(
      <RadialOrbitalTimeline
        items={[{ id: 1, title: 'Un', status: 'urgent' }]}
        statuses={{ urgent: { label: 'Urgent', tone: 'destructive' } }}
        layout={{ point: () => ({ x: 0, y: 0 }) }}
        renderNode={(item) => <span>nœud {item.id}</span>}
        defaultSelectedId={1}
      />,
    );
    expect(screen.getByText('Urgent')).toBeInTheDocument();
    expect(screen.getByText('nœud 1')).toBeInTheDocument();
  });

  it('tourne seule et se met en pause au survol', async () => {
    vi.useFakeTimers();
    render(<RadialOrbitalTimeline items={items} />);
    const at = () => node('Cadrage').style.left;
    const start = at();
    await React.act(() => vi.advanceTimersByTimeAsync(1000));
    expect(at()).not.toBe(start);
    fireEvent.pointerEnter(screen.getByRole('region'));
    const held = at();
    await React.act(() => vi.advanceTimersByTimeAsync(1000));
    expect(at()).toBe(held);
    vi.useRealTimers();
  });

  it('affiche l’état vide', () => {
    render(<RadialOrbitalTimeline items={[]} emptyState="Aucune étape" />);
    expect(screen.getByText('Aucune étape')).toBeInTheDocument();
  });
});
