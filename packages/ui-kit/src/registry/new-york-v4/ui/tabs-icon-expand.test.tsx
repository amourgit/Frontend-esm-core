/* eslint-disable testing-library/no-container, testing-library/no-node-access --
   tests structurels : la liste expose son contrat par attributs data-* et variables CSS
   (orientation, variante, sticky), et les zones internes n'ont ni rôle ni texte à cibler. */
import * as React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import {
  DiscreteTabs,
  TabsIconExpand,
  tabsIconExpandDefaultItems,
  tabsIconExpandIcons,
  type TabsIconExpandItem,
  type TabsIconExpandProps,
} from './tabs-icon-expand';

// =============================================================================
//  Tabs « Icon Expand » — contrat de configuration, orientation, sticky, clavier
//  (les ressorts et le fondu des libellés sont vérifiés dans la vitrine ; ici :
//  rôles, état, attributs, variables CSS, panneaux, feuille de style)
// =============================================================================

// happy-dom expose l'API Web Animations mais rejette `finished` à l'annulation : motion la détecte puis laisse
// des rejections non gérées. Sans elle, motion retombe sur ses animations JavaScript (comportement identique).
beforeAll(() => {
  delete (Element.prototype as { animate?: unknown }).animate;
});

const items: TabsIconExpandItem[] = [
  { value: 'a', label: 'Alpha', icon: tabsIconExpandIcons.Inbox, content: <p>Panneau A</p> },
  { value: 'b', label: 'Beta', icon: <svg data-testid="icon-b" />, content: <p>Panneau B</p>, badge: 3 },
  { value: 'c', label: 'Gamma', icon: tabsIconExpandIcons.Alerts, badge: true },
  { value: 'd', label: 'Delta', icon: tabsIconExpandIcons.Planner, disabled: true },
];

const setup = (props: Partial<TabsIconExpandProps> = {}) => render(<TabsIconExpand items={items} {...props} />);

const root = (container: HTMLElement) => container.querySelector<HTMLElement>('[data-slot="tabs-icon-expand"]')!;
const pills = (container: HTMLElement) => Array.from(container.querySelectorAll<HTMLElement>('.egen-tie-pill'));

describe('TabsIconExpand — rôles et état', () => {
  it('sans items, rend les trois onglets d’origine (Inbox, Planner, Alerts)', () => {
    render(<TabsIconExpand />);
    expect(screen.getAllByRole('tab')).toHaveLength(3);
    expect(tabsIconExpandDefaultItems.map((item) => item.label)).toEqual(['Inbox', 'Planner', 'Alerts']);
    expect(screen.getByRole('tab', { name: 'Inbox' })).toHaveAttribute('aria-selected', 'true');
  });

  it('expose tablist / tab / tabpanel avec le premier onglet actif', () => {
    setup({ listLabel: 'Exemple' });
    expect(screen.getByRole('tablist', { name: 'Exemple' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Alpha' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panneau A');
  });

  it('defaultValue choisit l’onglet de départ', () => {
    setup({ defaultValue: 'b' });
    expect(screen.getByRole('tab', { name: 'Beta' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panneau B');
  });

  it('non contrôlé : le clic change l’onglet et notifie', () => {
    const onValueChange = vi.fn();
    setup({ onValueChange });
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Beta' }), { button: 0 });
    expect(onValueChange).toHaveBeenCalledWith('b');
    expect(screen.getByRole('tab', { name: 'Beta' })).toHaveAttribute('aria-selected', 'true');
  });

  it('contrôlé : value prime, le clic ne change que via le parent', () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<TabsIconExpand items={items} value="a" onValueChange={onValueChange} />);
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Beta' }), { button: 0 });
    expect(onValueChange).toHaveBeenCalledWith('b');
    expect(screen.getByRole('tab', { name: 'Alpha' })).toHaveAttribute('aria-selected', 'true');
    rerender(<TabsIconExpand items={items} value="b" onValueChange={onValueChange} />);
    expect(screen.getByRole('tab', { name: 'Beta' })).toHaveAttribute('aria-selected', 'true');
  });

  it('un onglet désactivé ne s’active pas', () => {
    const onValueChange = vi.fn();
    setup({ onValueChange });
    const delta = screen.getByRole('tab', { name: 'Delta' });
    expect(delta).toBeDisabled();
    fireEvent.mouseDown(delta, { button: 0 });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('ne rend rien sans onglets', () => {
    const { container } = render(<TabsIconExpand items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('l’alias d’origine est le même composant', () => {
    expect(DiscreteTabs).toBe(TabsIconExpand);
  });
});

describe('TabsIconExpand — libellés', () => {
  it('labels="active" : seul l’onglet actif affiche son libellé, les autres gardent un nom accessible', () => {
    setup();
    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.queryByText('Beta')).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Beta' })).toHaveAttribute('aria-label', 'Beta');
  });

  it('labels="all" affiche tous les libellés', () => {
    setup({ labels: 'all' });
    for (const label of ['Alpha', 'Beta', 'Gamma', 'Delta']) expect(screen.getByText(label)).toBeInTheDocument();
  });

  it('labels="none" : icônes seules, noms accessibles conservés', () => {
    setup({ labels: 'none' });
    expect(screen.queryByText('Alpha')).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Alpha' })).toBeInTheDocument();
  });
});

describe('TabsIconExpand — orientation et clavier', () => {
  it.each(['horizontal', 'vertical'] as const)(
    'propage %s à la racine, à la liste et à aria-orientation',
    (orientation) => {
      const { container } = setup({ orientation });
      expect(root(container)).toHaveAttribute('data-orientation', orientation);
      expect(screen.getByRole('tablist')).toHaveAttribute('data-orientation', orientation);
      expect(screen.getByRole('tablist')).toHaveAttribute('aria-orientation', orientation);
    },
  );

  it('listPosition se reflète sur la racine', () => {
    const { container } = setup({ listPosition: 'end' });
    expect(root(container)).toHaveAttribute('data-list-position', 'end');
  });

  it('horizontal : ArrowRight déplace le focus (Radix le fait dans un setTimeout)', async () => {
    setup({ defaultValue: 'a' });
    const alpha = screen.getByRole('tab', { name: 'Alpha' });
    alpha.focus();
    fireEvent.keyDown(alpha, { key: 'ArrowRight' });
    await waitFor(() => expect(screen.getByRole('tab', { name: 'Beta' })).toHaveFocus());
  });

  it('vertical : ArrowDown déplace le focus', async () => {
    setup({ orientation: 'vertical', defaultValue: 'a' });
    const alpha = screen.getByRole('tab', { name: 'Alpha' });
    alpha.focus();
    fireEvent.keyDown(alpha, { key: 'ArrowDown' });
    await waitFor(() => expect(screen.getByRole('tab', { name: 'Beta' })).toHaveFocus());
  });

  it('vertical : ArrowRight est ignorée', () => {
    setup({ orientation: 'vertical', defaultValue: 'a' });
    const alpha = screen.getByRole('tab', { name: 'Alpha' });
    alpha.focus();
    fireEvent.keyDown(alpha, { key: 'ArrowRight' });
    expect(alpha).toHaveFocus();
  });
});

describe('TabsIconExpand — configuration → attributs et variables CSS', () => {
  it('valeurs par défaut = rendu d’origine (solid, md, ombre md, anneau, mono, capitales)', () => {
    const { container } = setup();
    const s = root(container).style;
    expect(pills(container)[0]).toHaveAttribute('data-variant', 'solid');
    expect(s.getPropertyValue('--egen-tie-pad-y')).toBe('12px');
    expect(s.getPropertyValue('--egen-tie-pad-x')).toBe('12px');
    expect(s.getPropertyValue('--egen-tie-pad-x-active')).toBe('16px');
    expect(s.getPropertyValue('--egen-tie-icon')).toBe('22px');
    expect(s.getPropertyValue('--egen-tie-case')).toBe('uppercase');
    expect(s.getPropertyValue('--egen-tie-shadow')).toContain('--shadow-md');
    expect(s.getPropertyValue('--egen-tie-ring')).toBe('2px solid var(--background)');
    expect(pills(container)[0]).toHaveStyle({ borderRadius: '25px' });
    for (const name of ['--egen-tie-accent', '--egen-tie-gap', '--egen-tie-font', '--egen-tie-sticky-top']) {
      expect(s.getPropertyValue(name)).toBe('');
    }
  });

  it.each([
    ['sm', '8px', '12px', '18px'],
    ['md', '12px', '16px', '22px'],
    ['lg', '14px', '20px', '26px'],
  ] as const)('size=%s', (size, padY, padActive, icon) => {
    const s = root(setup({ size }).container).style;
    expect(s.getPropertyValue('--egen-tie-pad-y')).toBe(padY);
    expect(s.getPropertyValue('--egen-tie-pad-x-active')).toBe(padActive);
    expect(s.getPropertyValue('--egen-tie-icon')).toBe(icon);
  });

  it('variant se pose sur chaque pastille ; l’ombre et l’anneau suivent la variante', () => {
    const { container: ghost } = setup({ variant: 'ghost' });
    expect(pills(ghost)[0]).toHaveAttribute('data-variant', 'ghost');
    expect(root(ghost).style.getPropertyValue('--egen-tie-shadow')).toBe('0 0 0 0 transparent');
    expect(root(ghost).style.getPropertyValue('--egen-tie-ring')).toBe('none');
    const { container: brutal } = setup({ variant: 'brutal' });
    expect(root(brutal).style.getPropertyValue('--egen-tie-shadow')).toContain('3px 3px 0 0');
  });

  it("l'ombre n'est jamais `none` (invalide dans la liste box-shadow : le contour inset de outline serait ignoré)", () => {
    for (const variant of ['solid', 'soft', 'outline', 'ghost', 'glass', 'inverse', 'brutal'] as const) {
      const { container, unmount } = setup({ variant });
      expect(root(container).style.getPropertyValue('--egen-tie-shadow')).not.toMatch(/(^|,)\s*none\s*($|,)/);
      unmount();
    }
    expect(document.getElementById('egen-tabs-icon-expand-styles')).not.toHaveTextContent(/--egen-tie-shadow, none\)/);
  });

  it('shadow et ring explicites prennent le pas sur la variante', () => {
    const s = root(setup({ variant: 'ghost', shadow: 'lg', ring: true }).container).style;
    expect(s.getPropertyValue('--egen-tie-shadow')).toContain('--shadow-lg');
    expect(s.getPropertyValue('--egen-tie-ring')).toBe('2px solid var(--background)');
  });

  it('accent, accentForeground, gap, iconSize, font, uppercase, stickyOffset', () => {
    const s = root(
      setup({
        accent: '#10b981',
        accentForeground: '#000',
        gap: 8,
        iconSize: 30,
        font: 'sans',
        uppercase: false,
        stickyOffset: '3rem',
      }).container,
    ).style;
    expect(s.getPropertyValue('--egen-tie-accent')).toBe('#10b981');
    expect(s.getPropertyValue('--egen-tie-on-accent')).toBe('#000');
    expect(s.getPropertyValue('--egen-tie-gap')).toBe('8px');
    expect(s.getPropertyValue('--egen-tie-icon')).toBe('30px');
    expect(s.getPropertyValue('--egen-tie-font')).toContain('--font-sans');
    expect(s.getPropertyValue('--egen-tie-case')).toBe('none');
    expect(s.getPropertyValue('--egen-tie-sticky-top')).toBe('3rem');
  });

  it('radius : nombre, jeton, valeur CSS', () => {
    const r = (radius: TabsIconExpandProps['radius']) => pills(setup({ radius }).container)[0].style.borderRadius;
    expect(r(10)).toBe('10px');
    expect(r('lg')).toBe('8px');
    expect(r('full')).toBe('9999px');
    expect(r('none')).toBe('0px');
    expect(r('40%')).toBe('40%');
  });

  it('liste : wrap, align, sticky, backdrop', () => {
    setup({ wrap: true, align: 'center', backdrop: 'blur' });
    const list = screen.getByRole('tablist');
    expect(list).toHaveAttribute('data-wrap', 'true');
    expect(list).toHaveAttribute('data-align', 'center');
    expect(list).toHaveAttribute('data-sticky', 'true');
    expect(list).toHaveAttribute('data-backdrop', 'blur');
  });

  it('valeurs par défaut de la liste : aucun attribut optionnel', () => {
    setup();
    const list = screen.getByRole('tablist');
    for (const a of ['data-wrap', 'data-align', 'data-backdrop']) expect(list).not.toHaveAttribute(a);
  });

  it('reducedMotion se reflète sur la racine', () => {
    const { container: auto } = setup();
    expect(root(auto)).toHaveAttribute('data-motion', 'auto');
    const { container: always } = setup({ reducedMotion: 'always' });
    expect(root(always)).toHaveAttribute('data-motion', 'reduce');
    const { container: never } = setup({ reducedMotion: 'never' });
    expect(root(never)).toHaveAttribute('data-motion', 'full');
  });

  it('classNames cible chaque zone', () => {
    const { container } = setup({
      className: 'r0',
      classNames: { root: 'r1', list: 'l1', item: 'i1', pill: 'p1', icon: 'ic1', content: 'c1' },
    });
    expect(root(container)).toHaveClass('egen-tie', 'r0', 'r1');
    expect(screen.getByRole('tablist')).toHaveClass('l1');
    expect(screen.getAllByRole('tab')[0]).toHaveClass('i1');
    expect(pills(container)[0]).toHaveClass('p1');
    expect(container.querySelector('.egen-tie-icon')).toHaveClass('ic1');
    expect(screen.getByRole('tabpanel')).toHaveClass('c1');
  });

  it('transmet les attributs natifs à la racine', () => {
    const { container } = setup({ id: 'mon-id', 'aria-label': 'Onglets' } as Partial<TabsIconExpandProps>);
    expect(root(container)).toHaveAttribute('id', 'mon-id');
  });
});

describe('TabsIconExpand — icônes et pastilles', () => {
  it('accepte un élément et un composant (qui reçoit size)', () => {
    setup({ iconSize: 30 });
    expect(screen.getByTestId('icon-b')).toBeInTheDocument();
    const { container } = setup({ iconSize: 30 });
    const svgs = Array.from(container.querySelectorAll('svg'));
    expect(svgs.some((svg) => svg.getAttribute('width') === '30')).toBe(true);
  });

  it('badge : nombre = compteur, true = point, absent = rien', () => {
    const { container } = setup();
    const badges = Array.from(container.querySelectorAll('.egen-tie-badge'));
    expect(badges).toHaveLength(2);
    expect(badges[0]).toHaveTextContent('3');
    expect(badges[0]).toHaveAttribute('data-count', 'true');
    expect(badges[1]).toBeEmptyDOMElement();
    expect(badges[1]).not.toHaveAttribute('data-count');
  });
});

describe('TabsIconExpand — panneaux', () => {
  it('un onglet sans contenu n’a pas de panneau', () => {
    setup({ defaultValue: 'c' });
    expect(screen.queryByRole('tabpanel')).not.toBeInTheDocument();
  });

  it('contentAnimation, contentDuration et contentEasing', () => {
    setup({ contentAnimation: 'rise', contentDuration: 500, contentEasing: 'linear', orientation: 'vertical' });
    const panel = screen.getByRole('tabpanel');
    expect(panel).toHaveAttribute('data-animation', 'rise');
    expect(panel).toHaveAttribute('data-orientation', 'vertical');
    const style = panel.parentElement!.style;
    expect(style.getPropertyValue('--egen-tie-dur')).toBe('500ms');
    expect(style.getPropertyValue('--egen-tie-ease')).toBe('linear');
  });

  it('sans animation, aucun attribut n’est posé', () => {
    setup();
    expect(screen.getByRole('tabpanel')).not.toHaveAttribute('data-animation');
  });
});

describe('TabsIconExpand — feuille de style', () => {
  const css = () => {
    setup();
    return document.getElementById('egen-tabs-icon-expand-styles')!.textContent!;
  };

  it('est injectée une seule fois', () => {
    setup();
    setup();
    expect(document.querySelectorAll('#egen-tabs-icon-expand-styles')).toHaveLength(1);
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

  it('couvre les 7 variantes', () => {
    const sheet = css();
    for (const v of ['soft', 'outline', 'ghost', 'glass', 'inverse', 'brutal']) {
      expect(sheet).toContain(`data-variant='${v}'`);
    }
  });

  it('la règle sticky de la liste est présente', () => {
    expect(css()).toContain(":where(.egen-tie-list[data-sticky='true']) {\n  position: sticky;");
  });

  it('la variante brutal active est déclarée après son fond de base (sinon le fond d’accent est écrasé)', () => {
    const sheet = css();
    const base = sheet.indexOf(":where(.egen-tie-pill[data-variant='brutal']) {");
    const active = sheet.indexOf(":where(.egen-tie-pill[data-variant='brutal'][data-active='true'])");
    expect(base).toBeGreaterThan(-1);
    expect(active).toBeGreaterThan(base);
  });
});
