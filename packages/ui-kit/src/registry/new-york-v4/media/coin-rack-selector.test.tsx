import React from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  CoinRackSelector,
  type CoinItem,
  type CoinRackHandle,
  coinRackInstances,
  coinRackLayouts,
  coinRackVariants,
  coinShapeOutline,
  resolveCoinRackConfig,
} from './coin-rack-selector';

// Pas de WebGL sous happy-dom : on vérifie la logique et le rendu DOM.
vi.mock('three', () => ({}));

const items: CoinItem[] = [
  { id: 'a', label: 'Alpha' },
  { id: 'b', label: 'Bravo', href: '#bravo' },
  { id: 'c', label: 'Charlie', disabled: true },
  { id: 'd', label: 'Delta' },
];

describe('CoinRackSelector — logique', () => {
  it('chaque disposition produit des poses et un cadrage finis', () => {
    for (const layout of Object.values(coinRackLayouts)) {
      const { total } = coinRackInstances(layout, 5, true);
      expect(total % 5).toBe(0);
      for (const offset of [-7, -1, -0.5, 0, 1, 12]) {
        const pose = layout.pose({ offset, index: 2, count: 5, total, lift: 0.5, time: 3, options: {} });
        expect([...pose.position, ...pose.rotation, pose.scale ?? 1].every(Number.isFinite)).toBe(true);
      }
      const camera = layout.camera({ count: 5, total, options: {} });
      expect([...camera.target, camera.fitWidth, camera.fitHeight].every(Number.isFinite)).toBe(true);
    }
  });

  it('les props explicites priment sur la variante', () => {
    const config = resolveCoinRackConfig('podium', { base: 'ring', layoutOptions: { spacing: 2 } });
    expect(config).toMatchObject({ layout: 'podium', base: 'ring', layoutOptions: { spacing: 2 } });
    for (const name of Object.keys(coinRackVariants)) {
      expect(resolveCoinRackConfig(name as keyof typeof coinRackVariants).layout).toBeTruthy();
    }
  });

  it('une grille ne boucle jamais, une forme libre est conservée', () => {
    expect(coinRackInstances(coinRackLayouts.grid, 5, true)).toEqual({ loops: false, total: 5 });
    const custom: Array<[number, number]> = [
      [0, 1],
      [1, -1],
      [-1, -1],
    ];
    expect(coinShapeOutline(custom)).toBe(custom);
    expect(coinShapeOutline('hexagon')).toHaveLength(6);
  });
});

describe('CoinRackSelector — composant', () => {
  it('navigue au clavier en sautant les éléments désactivés', async () => {
    const onActiveChange = vi.fn();
    render(<CoinRackSelector items={items} defaultIndex={1} autoPlay={false} onActiveChange={onActiveChange} />);
    screen.getAllByRole('link', { name: 'Bravo' })[0].focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onActiveChange).toHaveBeenLastCalledWith(items[3], 3);
  });

  it('expose une API impérative et déclenche onSelect', () => {
    const ref = React.createRef<CoinRackHandle>();
    const onSelect = vi.fn();
    render(<CoinRackSelector ref={ref} items={items} autoPlay={false} onSelect={onSelect} />);
    act(() => ref.current!.goTo(1));
    act(() => ref.current!.activate());
    expect(onSelect).toHaveBeenCalledWith(items[1], 1);
  });

  it('en mode contrôlé, ne bouge que si le parent le décide', () => {
    const ref = React.createRef<CoinRackHandle>();
    const onChange = vi.fn();
    render(<CoinRackSelector ref={ref} items={items} activeIndex={0} onActiveIndexChange={onChange} />);
    act(() => ref.current!.next());
    expect(onChange).toHaveBeenCalledWith(1);
    expect(ref.current!.getIndex()).toBe(0);
  });

  it('lit automatiquement selon l’intervalle fourni', () => {
    vi.useFakeTimers();
    const ref = React.createRef<CoinRackHandle>();
    render(<CoinRackSelector ref={ref} items={items} defaultIndex={0} autoPlay={{ interval: 100 }} />);
    act(() => void vi.advanceTimersByTime(110));
    expect(ref.current!.getIndex()).toBe(1);
    vi.useRealTimers();
  });

  it('garde l’index par défaut quand les données arrivent ensuite', () => {
    const ref = React.createRef<CoinRackHandle>();
    const { rerender } = render(<CoinRackSelector ref={ref} items={[]} emptyState="Rien" autoPlay={false} />);
    expect(screen.getByText('Rien')).toBeInTheDocument();
    rerender(<CoinRackSelector ref={ref} items={items} autoPlay={false} />);
    expect(ref.current!.getIndex()).toBe(2);
  });

  it('n’impose aucun texte ni contrôle et accepte les rendus sur mesure', () => {
    render(
      <CoinRackSelector
        items={items}
        autoPlay={false}
        label="none"
        controls="arrows"
        labels={{ previous: 'Back', next: 'Forward' }}
        renderLink={(props) => <a {...props} data-router="" />}
        footer={({ item }) => <span>Pied {item.label}</span>}
      />,
    );
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Forward' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Bravo' })).toHaveAttribute('data-router');
    expect(screen.getByText('Pied Charlie')).toBeInTheDocument();
  });
});
