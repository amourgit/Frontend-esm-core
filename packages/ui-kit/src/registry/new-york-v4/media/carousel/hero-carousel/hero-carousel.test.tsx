import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { describe, expect, it, vi } from 'vitest';
import {
  HeroCarousel,
  type HeroCarouselApi,
  heroCarouselLayouts,
  type HeroCarouselLayoutName,
  heroCarouselPresets,
  type HeroCarouselPresetName,
  heroCarouselTextAnimations,
  type HeroCarouselTextAnimationName,
} from './index';

// happy-dom annule les animations WAAPI avec une promesse rejetée : elles sont sautées en test.
MotionGlobalConfig.skipAnimations = true;

const items = [
  { id: 'a', title: 'Premier titre', meta: ['Lundi'], actions: [{ label: 'Ouvrir', href: '#a' }] },
  { id: 'b', title: 'Deuxième\ntitre' },
  { id: 'c', title: 'Troisième' },
];
const heading = () => screen.getAllByRole('heading').at(-1)!;
const card = (name: string) => screen.getByRole('button', { name, hidden: true });

describe('HeroCarousel', () => {
  it.each(Object.keys(heroCarouselPresets) as HeroCarouselPresetName[])('rend la variante %s', (variant) => {
    render(<HeroCarousel items={items} variant={variant} />);
    expect(heading()).toHaveTextContent('Premier titre');
  });

  it.each(Object.keys(heroCarouselLayouts) as HeroCarouselLayoutName[])(
    'la disposition %s produit des poses finies',
    (layout) => {
      const { pose } = heroCarouselLayouts[layout];
      if (!pose) return;
      const geometry = {
        cardHeight: 0.3,
        cardRatio: 0.75,
        minCardHeight: 96,
        maxCardHeight: 500,
        gap: 0.04,
        collapsed: 0.5,
        stripTop: 0.5,
        padding: 0.02,
        visible: 3,
        expand: 4,
      };
      for (const position of [0, 0.4, 4]) {
        for (let i = 0; i < 5; i += 1) {
          const result = pose({
            i,
            position,
            offset: i - position,
            count: 5,
            stage: { width: 1000, height: 600 },
            card: { width: 150, height: 200, gap: 8, padding: 20 },
            geometry,
          });
          expect(Object.values(result).every(Number.isFinite)).toBe(true);
          expect(result.width).toBeGreaterThanOrEqual(0);
        }
      }
    },
  );

  it.each(Object.keys(heroCarouselTextAnimations) as HeroCarouselTextAnimationName[])(
    'garde un titre accessible avec l’animation %s',
    (textAnimation) => {
      render(<HeroCarousel items={items} defaultIndex={1} textAnimation={textAnimation} />);
      expect(screen.getByText('Deuxième titre')).toBeInTheDocument();
    },
  );

  it('navigue au clic et au clavier, et notifie', () => {
    const onIndexChange = vi.fn();
    render(<HeroCarousel items={items} onIndexChange={onIndexChange} />);
    fireEvent.click(card('Troisième'));
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
    fireEvent.keyDown(screen.getByRole('region'), { key: 'ArrowLeft' });
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
  });

  it('borne sans boucle et revient au début avec boucle', () => {
    const ref = React.createRef<HeroCarouselApi>();
    const { rerender } = render(<HeroCarousel ref={ref} items={items} defaultIndex={2} arrows />);
    expect(screen.getByRole('button', { name: 'Suivant' })).toBeDisabled();
    rerender(<HeroCarousel ref={ref} items={items} defaultIndex={2} arrows loop />);
    fireEvent.click(screen.getByRole('button', { name: 'Suivant' }));
    expect(heading()).toHaveTextContent('Premier titre');
  });

  it('avance seul en lecture automatique, puis se met en pause', async () => {
    vi.useFakeTimers();
    const onIndexChange = vi.fn();
    render(<HeroCarousel items={items} autoplay autoplayDelay={1000} onIndexChange={onIndexChange} />);
    await React.act(() => vi.advanceTimersByTimeAsync(1000));
    expect(onIndexChange).toHaveBeenCalledWith(1);
    fireEvent.click(screen.getByRole('button', { name: 'Mettre en pause' }));
    onIndexChange.mockClear();
    await React.act(() => vi.advanceTimersByTimeAsync(5000));
    expect(onIndexChange).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('accepte un rendu et une disposition sur mesure', () => {
    render(
      <HeroCarousel
        items={items}
        layout={{ placement: 'center', pose: ({ i }) => ({ x: i * 10, y: 0, width: 10, height: 10 }) }}
        renderContent={(item) => <h2>sur mesure {item.id}</h2>}
        renderCard={(item) => <span>carte {item.id}</span>}
      />,
    );
    expect(heading()).toHaveTextContent('sur mesure a');
    expect(screen.getByText('carte c')).toBeInTheDocument();
  });

  it('affiche l’état vide sans élément, puis les éléments arrivés ensuite', () => {
    const { rerender } = render(<HeroCarousel items={[]} emptyState="Rien à afficher" />);
    expect(screen.getByText('Rien à afficher')).toBeInTheDocument();
    rerender(<HeroCarousel items={items} emptyState="Rien à afficher" />);
    expect(heading()).toHaveTextContent('Premier titre');
  });
});
