/* eslint-disable testing-library/no-container, testing-library/no-node-access --
   tests structurels : la barre expose son contrat par attributs data-* et variables CSS
   (orientation, bord porteur, sticky, verre), et l'élément courant se lit sur data-active. */
import * as React from 'react';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import {
  LiquidGlassContourNavigation,
  TabsContourDome,
  tabsContourPresets,
  useSectionSpy,
  type TabsContourDomeProps,
  type TabsContourItem,
} from './tabs-contour-dome';

// =============================================================================
//  Tabs « Contour Dome » — contrat de configuration, orientation, sticky, clavier
//  (le rendu du verre et du dôme est vérifié dans la vitrine ; ici : structure,
//  attributs, variables CSS, interaction, hook de suivi de section)
// =============================================================================

const items: TabsContourItem[] = [
  { id: 'a', label: 'Aperçu', href: '#a' },
  { id: 'b', label: 'Usage', href: '#b' },
  { id: 'c', label: 'API', href: '#c', badge: 'mis à jour' },
];

const iconItems: TabsContourItem[] = items.map((item) => ({ ...item, icon: <svg data-testid={`i-${item.id}`} /> }));

const setup = (props: Partial<TabsContourDomeProps> = {}) =>
  render(<TabsContourDome items={items} defaultActiveId="a" {...props} />);

const root = (container: HTMLElement) => container.querySelector<HTMLElement>('[data-slot="tabs-contour-dome"]')!;
const bar = () => screen.getByRole('navigation');

afterEach(() => vi.restoreAllMocks());

describe('TabsContourDome — structure', () => {
  it('rend un repère de navigation nommé avec de vrais liens', () => {
    setup({ label: 'Plan de la page' });
    expect(screen.getByRole('navigation', { name: 'Plan de la page' })).toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(3);
    expect(screen.getByRole('link', { name: 'Aperçu' })).toHaveAttribute('href', '#a');
  });

  it("marque l'élément courant (aria-current + data-active)", () => {
    setup({ defaultActiveId: 'b' });
    const current = screen.getByRole('link', { name: 'Usage' });
    expect(current).toHaveAttribute('aria-current', 'location');
    expect(current).toHaveAttribute('data-active', 'true');
    expect(screen.getByRole('link', { name: 'Aperçu' })).not.toHaveAttribute('aria-current');
  });

  it('sans élément courant, aucun lien n’est actif (ligne plate)', () => {
    setup({ defaultActiveId: undefined });
    expect(screen.queryByRole('link', { current: 'location' })).not.toBeInTheDocument();
  });

  it('un badge enrichit le nom accessible', () => {
    setup();
    expect(screen.getByRole('link', { name: 'API, mis à jour' })).toBeInTheDocument();
  });

  it('ne rend rien sans éléments', () => {
    const { container } = render(<TabsContourDome items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("l'alias d'origine est le même composant", () => {
    expect(LiquidGlassContourNavigation).toBe(TabsContourDome);
  });
});

describe('TabsContourDome — orientation et bord porteur', () => {
  it.each([
    ['horizontal', 'end', 'bottom'],
    ['horizontal', 'start', 'top'],
    ['vertical', 'end', 'right'],
    ['vertical', 'start', 'left'],
  ] as const)('%s + contourSide=%s → sol au bord %s', (orientation, contourSide, floor) => {
    const { container } = setup({ orientation, contourSide });
    expect(root(container)).toHaveAttribute('data-orientation', orientation);
    expect(bar()).toHaveAttribute('data-orientation', orientation);
    expect(bar()).toHaveAttribute('data-floor', floor);
  });

  it('la ligne est générée en repère horizontal puis transposée par une matrice SVG', () => {
    const matrix = (props: Partial<TabsContourDomeProps>) => {
      const { container, unmount } = setup(props);
      const value = container.querySelector('svg.egen-tcd-line g')?.getAttribute('transform') ?? null;
      unmount();
      return value;
    };
    expect(matrix({ orientation: 'horizontal' })).toBeNull();
    expect(matrix({ orientation: 'horizontal', contourSide: 'start' })).toBe('matrix(1 0 0 -1 0 48)');
    expect(matrix({ orientation: 'vertical' })).toBe('matrix(0 1 1 0 0 0)');
    expect(matrix({ orientation: 'vertical', contourSide: 'start' })).toBe('matrix(0 1 -1 0 48 0)');
  });

  it('alignement par défaut : centré en horizontal, au début en vertical', () => {
    setup();
    expect(bar()).toHaveAttribute('data-align', 'center');
  });

  it('alignement par défaut en vertical', () => {
    setup({ orientation: 'vertical' });
    expect(bar()).toHaveAttribute('data-align', 'start');
  });

  it('align explicite', () => {
    setup({ align: 'end' });
    expect(bar()).toHaveAttribute('data-align', 'end');
  });
});

describe('TabsContourDome — sticky', () => {
  it.each(['horizontal', 'vertical'] as const)('collée par défaut en %s', (orientation) => {
    const { container } = setup({ orientation });
    expect(root(container)).toHaveAttribute('data-sticky', 'true');
  });

  it('sticky={false} libère la barre', () => {
    const { container } = setup({ sticky: false });
    expect(root(container)).not.toHaveAttribute('data-sticky');
  });

  it('stickyOffset pose la variable CSS', () => {
    const { container } = setup({ stickyOffset: 16 });
    expect(root(container).style.getPropertyValue('--egen-tcd-sticky-top')).toBe('16px');
  });

  it('la feuille de style porte la règle sticky', () => {
    setup();
    expect(document.getElementById('egen-tabs-contour-dome-styles')!).toHaveTextContent(
      /\[data-sticky='true'\]\) \{ position: sticky; top: var\(--egen-tcd-sticky-top/,
    );
  });
});

describe('TabsContourDome — configuration → variables CSS', () => {
  const vars = (props: Partial<TabsContourDomeProps>) => root(setup(props).container).style;

  it('valeurs par défaut = rendu d’origine', () => {
    const s = vars({});
    expect(s.getPropertyValue('--egen-tcd-size')).toBe('48px');
    expect(s.getPropertyValue('--egen-tcd-blur')).toBe('8px');
    expect(s.getPropertyValue('--egen-tcd-opacity')).toBe('0.58');
    expect(s.getPropertyValue('--egen-tcd-saturation')).toBe('1.5');
    expect(s.getPropertyValue('--egen-tcd-edge')).toBe('1');
    expect(s.getPropertyValue('--egen-tcd-stroke')).toBe('1.5px');
    expect(s.getPropertyValue('--egen-tcd-item-min')).toBe('44px');
    for (const name of ['--egen-tcd-tint', '--egen-tcd-accent', '--egen-tcd-radius', '--egen-tcd-max']) {
      expect(s.getPropertyValue(name)).toBe('');
    }
  });

  it('size et icônes déterminent l’épaisseur', () => {
    expect(vars({ size: 'sm' }).getPropertyValue('--egen-tcd-size')).toBe('40px');
    expect(vars({ size: 'lg' }).getPropertyValue('--egen-tcd-size')).toBe('56px');
    const withIcons = root(render(<TabsContourDome items={iconItems} defaultActiveId="a" />).container);
    expect(withIcons.style.getPropertyValue('--egen-tcd-size')).toBe('64px');
    expect(withIcons.style.getPropertyValue('--egen-tcd-item-min')).toBe('74px');
  });

  it('thickness est prioritaire sur size', () => {
    expect(vars({ size: 'sm', thickness: 80 }).getPropertyValue('--egen-tcd-size')).toBe('80px');
  });

  it('en vertical, la taille minimale d’un élément avec icônes est 64', () => {
    const el = root(render(<TabsContourDome items={iconItems} orientation="vertical" defaultActiveId="a" />).container);
    expect(el.style.getPropertyValue('--egen-tcd-item-min')).toBe('64px');
  });

  it('verre : glass, accent, radius, maxSize, itemMin', () => {
    const s = vars({
      glass: { blur: 20, opacity: 0.3, saturation: 1.1, edge: 0.5, tint: '#abcdef' },
      accent: '#ff0000',
      radius: 12,
      maxSize: '70vh',
      itemMin: 90,
    });
    expect(s.getPropertyValue('--egen-tcd-blur')).toBe('20px');
    expect(s.getPropertyValue('--egen-tcd-opacity')).toBe('0.3');
    expect(s.getPropertyValue('--egen-tcd-saturation')).toBe('1.1');
    expect(s.getPropertyValue('--egen-tcd-edge')).toBe('0.5');
    expect(s.getPropertyValue('--egen-tcd-tint')).toBe('#abcdef');
    expect(s.getPropertyValue('--egen-tcd-accent')).toBe('#ff0000');
    expect(s.getPropertyValue('--egen-tcd-radius')).toBe('12px');
    expect(s.getPropertyValue('--egen-tcd-max')).toBe('70vh');
    expect(s.getPropertyValue('--egen-tcd-item-min')).toBe('90px');
  });

  it('les valeurs hors bornes sont ramenées dans leurs limites', () => {
    const s = vars({ glass: { blur: 999, opacity: 5, saturation: 0, edge: -3 }, line: { width: 99 } });
    expect(s.getPropertyValue('--egen-tcd-blur')).toBe('40px');
    expect(s.getPropertyValue('--egen-tcd-opacity')).toBe('0.95');
    expect(s.getPropertyValue('--egen-tcd-saturation')).toBe('0.5');
    expect(s.getPropertyValue('--egen-tcd-edge')).toBe('0');
    expect(s.getPropertyValue('--egen-tcd-stroke')).toBe('6px');
  });

  it('preset : applique tint, accent et schéma, que glass/accent/theme surchargent', () => {
    const smoke = root(setup({ preset: 'smoke' }).container);
    expect(smoke).toHaveAttribute('data-theme', 'dark');
    expect(smoke.style.getPropertyValue('--egen-tcd-tint')).toBe('#0b1220');
    expect(smoke.style.getPropertyValue('--egen-tcd-accent')).toBe('#93c5fd');
    const over = root(setup({ preset: 'smoke', theme: 'light', accent: '#111111', glass: { tint: '#fff' } }).container);
    expect(over).toHaveAttribute('data-theme', 'light');
    expect(over.style.getPropertyValue('--egen-tcd-accent')).toBe('#111111');
    expect(over.style.getPropertyValue('--egen-tcd-tint')).toBe('#fff');
  });

  it('le preset clear reproduit les constantes d’origine', () => {
    expect(tabsContourPresets.clear.glass).toEqual({
      blur: 8,
      opacity: 0.58,
      saturation: 1.5,
      edge: 1,
      distortion: 16,
    });
    expect(Object.keys(tabsContourPresets)).toEqual(['clear', 'frost', 'crystal', 'smoke', 'aurora', 'sunset', 'mint']);
  });

  it('labels, fill, line.glow et icônes se reflètent sur la barre', () => {
    render(<TabsContourDome items={iconItems} defaultActiveId="a" labels="hidden" fill line={{ glow: false }} />);
    expect(bar()).toHaveAttribute('data-labels', 'hidden');
    expect(bar()).toHaveAttribute('data-fill', 'true');
    expect(bar()).toHaveAttribute('data-glow', 'false');
    expect(bar()).toHaveAttribute('data-icons');
    // libellés masqués visuellement mais conservés pour les lecteurs d'écran
    expect(screen.getByRole('link', { name: 'Aperçu' })).toBeInTheDocument();
  });

  it('classNames cible chaque zone', () => {
    const { container } = setup({
      className: 'r0',
      classNames: { root: 'r1', bar: 'b1', link: 'l1', label: 'lb1', surface: 's1', scroll: 'sc1' },
    });
    expect(root(container)).toHaveClass('egen-tcd', 'r0', 'r1');
    expect(bar()).toHaveClass('b1');
    expect(screen.getAllByRole('link')[0]).toHaveClass('l1');
    expect(container.querySelector('.egen-tcd-label')).toHaveClass('lb1');
    expect(container.querySelector('.egen-tcd-surface')).toHaveClass('s1');
    expect(container.querySelector('.egen-tcd-scroll')).toHaveClass('sc1');
  });
});

describe('TabsContourDome — interaction', () => {
  it('non contrôlé : le clic change l’élément courant et notifie', () => {
    const onNavigate = vi.fn((_: TabsContourItem, event: React.MouseEvent) => event.preventDefault());
    const onActiveChange = vi.fn();
    setup({ onNavigate, onActiveChange });
    fireEvent.click(screen.getByRole('link', { name: 'Usage' }));
    expect(onNavigate).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' }), expect.anything());
    expect(onActiveChange).toHaveBeenCalledWith('b');
    expect(screen.getByRole('link', { name: 'Usage' })).toHaveAttribute('data-active', 'true');
  });

  it('contrôlé : activeId prime, le clic ne change que via le parent', () => {
    const onActiveChange = vi.fn();
    const { rerender } = render(
      <TabsContourDome
        items={items}
        activeId="a"
        onActiveChange={onActiveChange}
        onNavigate={(_, event) => event.preventDefault()}
      />,
    );
    fireEvent.click(screen.getByRole('link', { name: 'Usage' }));
    expect(onActiveChange).toHaveBeenCalledWith('b');
    expect(screen.getByRole('link', { name: 'Aperçu' })).toHaveAttribute('data-active', 'true');
    rerender(<TabsContourDome items={items} activeId="b" />);
    expect(screen.getByRole('link', { name: 'Usage' })).toHaveAttribute('data-active', 'true');
  });

  it('un clic modifié (Ctrl) laisse le navigateur faire', () => {
    const onNavigate = vi.fn();
    setup({ onNavigate });
    fireEvent.click(screen.getByRole('link', { name: 'Usage' }), { ctrlKey: true });
    expect(onNavigate).not.toHaveBeenCalled();
  });
});

describe('TabsContourDome — clavier', () => {
  const focusFirst = () => {
    const first = screen.getByRole('link', { name: 'Aperçu' });
    act(() => first.focus());
    return first;
  };

  it('horizontal : flèches gauche/droite, Home et End', () => {
    setup();
    const first = focusFirst();
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(screen.getByRole('link', { name: 'Usage' })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole('link', { name: 'Usage' }), { key: 'End' });
    expect(screen.getByRole('link', { name: 'API, mis à jour' })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole('link', { name: 'API, mis à jour' }), { key: 'ArrowRight' });
    expect(first).toHaveFocus();
    fireEvent.keyDown(first, { key: 'ArrowLeft' });
    expect(screen.getByRole('link', { name: 'API, mis à jour' })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole('link', { name: 'API, mis à jour' }), { key: 'Home' });
    expect(first).toHaveFocus();
  });

  it('horizontal : Haut/Bas sont ignorés', () => {
    setup();
    const first = focusFirst();
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(first).toHaveFocus();
  });

  it('vertical : flèches haut/bas ; gauche/droite sont ignorées', () => {
    setup({ orientation: 'vertical' });
    const first = focusFirst();
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(first).toHaveFocus();
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(screen.getByRole('link', { name: 'Usage' })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole('link', { name: 'Usage' }), { key: 'ArrowUp' });
    expect(first).toHaveFocus();
  });

  it('les touches avec modificateur ne déplacent pas le focus', () => {
    setup();
    const first = focusFirst();
    fireEvent.keyDown(first, { key: 'ArrowRight', shiftKey: true });
    expect(first).toHaveFocus();
  });
});

describe('TabsContourDome — feuille de style', () => {
  const css = () => {
    setup();
    return document.getElementById('egen-tabs-contour-dome-styles')!.textContent!;
  };

  it('est injectée une seule fois', () => {
    setup();
    setup();
    expect(document.querySelectorAll('#egen-tabs-contour-dome-styles')).toHaveLength(1);
  });

  it("aucun pseudo-élément n'est écrit à l'intérieur d'un :where() (règle invalide, ignorée en silence par les navigateurs)", () => {
    expect(css()).not.toMatch(/:where\([^)]*::/);
  });

  it('toutes les règles de sélecteur sont en :where() (spécificité 0 : les classes Tailwind du consommateur gagnent)', () => {
    const offenders = css()
      .split('\n')
      .filter((l) => /^\S.*\{$/.test(l) && !/^(:where\(|@)/.test(l));
    expect(offenders).toEqual([]);
  });
});

/** happy-dom n'a pas de mise en page : on simule la position verticale de chaque section. */
function mockSections(tops: Record<string, number>) {
  document.body.innerHTML = Object.keys(tops)
    .map((id) => `<section id="${id}"></section>`)
    .join('');
  for (const [id, top] of Object.entries(tops)) {
    const el = document.getElementById(id)!;
    el.getBoundingClientRect = () => ({
      top,
      bottom: top + 200,
      left: 0,
      right: 0,
      width: 0,
      height: 200,
      x: 0,
      y: top,
      toJSON: () => ({}),
    });
  }
}

describe('useSectionSpy', () => {
  it('démarre sur le premier id et goTo sélectionne la section visée', () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    mockSections({ s1: 0, s2: 600 });
    const { result } = renderHook(() => useSectionSpy(['s1', 's2']));
    expect(result.current[0]).toBe('s1');
    act(() => result.current[1]('s2'));
    expect(result.current[0]).toBe('s2');
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it('goTo ignore un id inconnu', () => {
    mockSections({ s1: 0 });
    const { result } = renderHook(() => useSectionSpy(['s1']));
    act(() => result.current[1]('absent'));
    expect(result.current[0]).toBe('s1');
  });

  it('suit le scroll : la section dont le haut passe sous le décalage devient active', async () => {
    mockSections({ x1: 0, x2: 600, x3: 1200 });
    const { result } = renderHook(() => useSectionSpy(['x1', 'x2', 'x3'], { offset: 50 }));
    expect(result.current[0]).toBe('x1');
    // x2 remonte à 10 px du haut : il passe sous le décalage de 50 px
    document.getElementById('x2')!.getBoundingClientRect = () => ({
      top: 10,
      bottom: 210,
      left: 0,
      right: 0,
      width: 0,
      height: 200,
      x: 0,
      y: 10,
      toJSON: () => ({}),
    });
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    await waitFor(() => expect(result.current[0]).toBe('x2'));
  });
});
