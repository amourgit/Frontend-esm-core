import * as React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { Tabs, TabsContent, TabsList, TabsTrigger, tabsFeels, tabsPalettes, type TabsListProps } from './tabs';

// Assertions internes au composant (attributs data-*, feuille de style injectée,
// goutte CSS de secours) : pas d'équivalent dans les requêtes Testing Library.
/* eslint-disable testing-library/no-container, testing-library/no-node-access */

// =============================================================================
//  Tabs « Liquid Waterline » — contrat de configuration
//  jsdom/happy-dom n'ont pas WebGL : le rendu passe par la goutte CSS de secours,
//  ce qui suffit pour vérifier les attributs, l'orientation et la configuration.
// =============================================================================

type Orientation = 'horizontal' | 'vertical';

const renderTabs = (
  listProps: Partial<TabsListProps> = {},
  rootProps: { orientation?: Orientation; listPosition?: 'start' | 'end' } = {},
) =>
  render(
    <Tabs defaultValue="a" {...rootProps}>
      <TabsList {...listProps}>
        <TabsTrigger value="a">Alpha</TabsTrigger>
        <TabsTrigger value="b" fx="drop">
          Beta
        </TabsTrigger>
      </TabsList>
      <TabsContent value="a" animation="rise" duration={500} easing="linear">
        Contenu A
      </TabsContent>
      <TabsContent value="b">Contenu B</TabsContent>
    </Tabs>,
  );

const list = () => screen.getByRole('tablist');

describe('Tabs — orientation', () => {
  it.each<Orientation>(['horizontal', 'vertical'])('propage %s à la racine et à la liste', (orientation) => {
    const { container } = renderTabs({}, { orientation });
    expect(container.querySelector('[data-slot="tabs"]')).toHaveAttribute('data-orientation', orientation);
    expect(list()).toHaveAttribute('data-orientation', orientation);
    expect(list()).toHaveAttribute('aria-orientation', orientation);
  });

  it('une liste imbriquée garde sa propre orientation', () => {
    render(
      <Tabs defaultValue="a" orientation="vertical">
        <TabsList aria-label="externe">
          <TabsTrigger value="a">A</TabsTrigger>
        </TabsList>
        <TabsContent value="a">
          <Tabs defaultValue="x">
            <TabsList aria-label="interne">
              <TabsTrigger value="x">X</TabsTrigger>
            </TabsList>
          </Tabs>
        </TabsContent>
      </Tabs>,
    );
    expect(screen.getByLabelText('externe')).toHaveAttribute('data-orientation', 'vertical');
    expect(screen.getByLabelText('interne')).toHaveAttribute('data-orientation', 'horizontal');
  });

  it('listPosition se reflète sur la racine', () => {
    const { container } = renderTabs({}, { listPosition: 'end' });
    expect(container.querySelector('[data-slot="tabs"]')).toHaveAttribute('data-list-position', 'end');
  });

  it('la goutte CSS suit l’axe : largeur en horizontal, hauteur en vertical', async () => {
    const { container: containerH, unmount } = renderTabs({ renderer: 'css' }, { orientation: 'horizontal' });
    const dropH = containerH.querySelector<HTMLElement>('.egen-liquid-drop')!;
    await waitFor(() => expect(dropH.style.transform).toContain('translateX'));
    expect(dropH.style.transform).toContain('scaleY');
    unmount();
    const { container: containerV } = renderTabs({ renderer: 'css' }, { orientation: 'vertical' });
    const dropV = containerV.querySelector<HTMLElement>('.egen-liquid-drop')!;
    await waitFor(() => expect(dropV.style.transform).toContain('translateY'));
    expect(dropV.style.transform).toContain('scaleX');
  });
});

describe('TabsList — configuration', () => {
  it('valeurs par défaut = rendu d’origine', () => {
    renderTabs();
    expect(list()).toHaveAttribute('data-size', 'md');
    expect(list()).toHaveAttribute('data-palette', 'aqua');
    expect(list()).toHaveAttribute('data-feel', 'liquid');
    expect(list()).not.toHaveAttribute('data-fill');
    expect(list()).not.toHaveAttribute('data-motion');
    expect(list()).not.toHaveAttribute('data-align');
  });

  it('reflète size, palette, feel, fill, triggerAlign, compact, reducedMotion', () => {
    renderTabs({
      size: 'lg',
      palette: 'ember',
      feel: 'jelly',
      fill: true,
      triggerAlign: 'start',
      compact: true,
      reducedMotion: 'always',
    });
    expect(list()).toHaveAttribute('data-size', 'lg');
    expect(list()).toHaveAttribute('data-palette', 'ember');
    expect(list()).toHaveAttribute('data-feel', 'jelly');
    expect(list()).toHaveAttribute('data-fill', 'true');
    expect(list()).toHaveAttribute('data-align', 'start');
    expect(list()).toHaveAttribute('data-compact', 'true');
    expect(list()).toHaveAttribute('data-motion', 'reduce');
  });

  it('reducedMotion="never" force les animations', () => {
    renderTabs({ reducedMotion: 'never' });
    expect(list()).toHaveAttribute('data-motion', 'full');
  });

  it('gap, inset et palette posent les variables CSS', () => {
    renderTabs({ gap: 6, inset: '0.5rem', colors: { accent: '#ff0000' } });
    const style = list().style;
    expect(style.getPropertyValue('--egen-lq-gap')).toBe('6px');
    expect(style.getPropertyValue('--egen-lq-inset')).toBe('0.5rem');
    expect(style.getPropertyValue('--egen-lq-accent')).toBe('#ff0000');
  });

  it('speed ralentit les scènes icône via --egen-lq-fxs (bornée 0.25–2)', () => {
    renderTabs({ speed: 0.5 });
    expect(list().style.getPropertyValue('--egen-lq-fxs')).toBe('2');
  });

  it('l’accent de secours suit la palette', () => {
    renderTabs({ palette: 'lagoon' });
    expect(list().style.getPropertyValue('--egen-lq-accent')).toBe(tabsPalettes.lagoon.accent);
  });

  it('la variante line ignore les props liquides sans les fuiter dans le DOM', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    renderTabs({ variant: 'line', palette: 'ember', feel: 'jelly', size: 'lg', speed: 2 });
    expect(list()).toHaveAttribute('data-variant', 'line');
    expect(list()).not.toHaveAttribute('data-palette');
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it('compose les gestionnaires pointer de l’utilisateur avec ceux de l’eau', () => {
    const onPointerMove = vi.fn();
    const onPointerDown = vi.fn();
    const onPointerLeave = vi.fn();
    renderTabs({ onPointerMove, onPointerDown, onPointerLeave });
    fireEvent.pointerMove(list());
    fireEvent.pointerDown(list());
    fireEvent.pointerLeave(list());
    expect(onPointerMove).toHaveBeenCalledTimes(1);
    expect(onPointerDown).toHaveBeenCalledTimes(1);
    expect(onPointerLeave).toHaveBeenCalledTimes(1);
  });
});

describe('TabsList — sticky', () => {
  it.each<Orientation>(['horizontal', 'vertical'])('collée par défaut en %s', (orientation) => {
    renderTabs({}, { orientation });
    expect(list()).toHaveAttribute('data-sticky', 'true');
  });

  it('la variante line est collée aussi', () => {
    renderTabs({ variant: 'line' });
    expect(list()).toHaveAttribute('data-sticky', 'true');
  });

  it('sticky={false} libère la liste', () => {
    renderTabs({ sticky: false });
    expect(list()).not.toHaveAttribute('data-sticky');
  });

  it('stickyOffset et backdrop se reflètent', () => {
    renderTabs({ stickyOffset: 16, backdrop: 'blur' });
    expect(list().style.getPropertyValue('--egen-lq-sticky-top')).toBe('16px');
    expect(list()).toHaveAttribute('data-backdrop', 'blur');
  });

  it('backdrop par défaut : aucun attribut (design inchangé)', () => {
    renderTabs();
    expect(list()).not.toHaveAttribute('data-backdrop');
  });

  it('la feuille de style porte la règle sticky', () => {
    renderTabs();
    expect(document.getElementById('egen-tabs-styles')!).toHaveTextContent(
      '[data-slot="tabs-list"][data-sticky="true"]{position:sticky',
    );
  });
});

describe('presets', () => {
  it('aqua / liquid reproduisent les constantes d’origine', () => {
    expect(tabsPalettes.aqua).toMatchObject({
      tint: [0.8, 0.95, 1],
      tintDark: [0.55, 0.82, 1],
      rim: [0, 0.42, 0.78],
      rimDark: [0.1, 0.55, 0.95],
      shadow: [0, 0.14, 0.36],
      iridescence: 0.35,
      gloss: 1,
    });
    expect(tabsFeels.liquid).toMatchObject({
      stiffness: 210,
      damping: 25,
      tailStiffness: 72,
      tailDamping: 13,
      lag: 70,
      droplets: 3,
    });
  });

  it('toutes les sensations sont stables (amortissement × pas de 20 ms < 2)', () => {
    for (const feel of Object.values(tabsFeels)) {
      expect(feel.damping * 0.02).toBeLessThan(2);
      expect(feel.tailDamping * 0.02).toBeLessThan(2);
      expect(feel.droplets).toBeGreaterThanOrEqual(0);
      expect(feel.droplets).toBeLessThanOrEqual(4);
    }
  });
});

describe('TabsTrigger / TabsContent', () => {
  it('fx est posé sur un attribut qui survit aux activations', () => {
    renderTabs();
    const beta = screen.getByRole('tab', { name: 'Beta' });
    expect(beta).toHaveAttribute('data-fx-scene', 'drop');
    fireEvent.mouseDown(beta, { button: 0 });
    fireEvent.click(beta);
    expect(beta).toHaveAttribute('data-fx-scene', 'drop');
  });

  it('TabsContent expose animation, durée et courbe', () => {
    renderTabs();
    const panel = screen.getByRole('tabpanel');
    expect(panel).toHaveAttribute('data-animation', 'rise');
    expect(panel.style.getPropertyValue('--egen-tc-dur')).toBe('500ms');
    expect(panel.style.getPropertyValue('--egen-tc-ease')).toBe('linear');
  });

  it('sans animation, aucun attribut n’est posé', () => {
    render(
      <Tabs defaultValue="b">
        <TabsList>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="b">B</TabsContent>
      </Tabs>,
    );
    expect(screen.getByRole('tabpanel')).not.toHaveAttribute('data-animation');
  });

  it('la feuille de style est injectée une seule fois', () => {
    renderTabs();
    renderTabs();
    expect(document.querySelectorAll('#egen-tabs-styles')).toHaveLength(1);
  });
});
