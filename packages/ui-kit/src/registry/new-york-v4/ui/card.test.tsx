/* eslint-disable testing-library/no-container, testing-library/no-node-access --
   tests structurels : les décorations des variantes sont aria-hidden par conception (ni rôle ni texte à cibler),
   et la structure data-slot / variables CSS est justement le contrat vérifié ici. */
import * as React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  DecoratedCard,
  cardVariantNames,
  type CardProps,
  type CardVariant,
} from './card';

// =============================================================================
//  Card « DecoratedCard » — contrat de configuration et compatibilité
//  (le rendu visuel est vérifié dans la vitrine ; ici : structure, attributs,
//  variables CSS, états, API composée, feuille de style)
// =============================================================================

const root = (container: HTMLElement) => container.querySelector<HTMLElement>('[data-slot="card"]')!;
const renderCard = (props: Partial<CardProps> = {}) =>
  render(
    <Card title="Titre" description="Description" {...props}>
      <span>Contenu</span>
    </Card>,
  );

describe('Card — variantes', () => {
  it('expose les 10 variantes du composant source', () => {
    expect(cardVariantNames).toEqual([
      'default',
      'dots',
      'gradient',
      'plus',
      'neubrutalism',
      'inner',
      'lifted',
      'corners',
      'glass',
      'mirror',
    ]);
  });

  it.each(cardVariantNames as CardVariant[])('rend la variante %s avec son titre et son contenu', (variant) => {
    const { container } = renderCard({ variant });
    expect(root(container)).toHaveAttribute('data-variant', variant);
    expect(screen.getByRole('heading', { name: 'Titre' })).toBeInTheDocument();
    expect(screen.getByText('Description')).toBeInTheDocument();
    expect(screen.getByText('Contenu')).toBeInTheDocument();
  });

  it('chaque variante porte ses décorations', () => {
    const count = (variant: CardVariant, selector: string) => {
      const { container, unmount } = renderCard({ variant });
      const n = container.querySelectorAll(selector).length;
      unmount();
      return n;
    };
    expect(count('dots', '.egen-card__dot')).toBe(4);
    expect(count('dots', '.egen-card__hline')).toBe(2);
    expect(count('gradient', '.egen-card__gline')).toBe(2);
    expect(count('gradient', '.egen-card__gside')).toBe(2);
    expect(count('plus', '.egen-card__plus')).toBe(4);
    expect(count('corners', '.egen-card__bracket')).toBe(4);
    expect(count('inner', '.egen-card__inner-panel')).toBe(1);
    expect(count('glass', '.egen-card__sweep, .egen-card__ring')).toBe(2);
    expect(count('mirror', '.egen-card__mirror-surface')).toBe(1);
    expect(count('mirror', '.egen-card__mirror-shadow')).toBe(1);
    expect(count('default', '[class*="egen-card__"][aria-hidden]')).toBe(0);
  });

  it('decorated={false} ne garde que le cadre', () => {
    for (const variant of ['dots', 'gradient', 'plus', 'corners', 'glass', 'mirror'] as CardVariant[]) {
      const { container, unmount } = renderCard({ variant, decorated: false });
      expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(0);
      expect(screen.getByText('Contenu')).toBeInTheDocument();
      unmount();
    }
  });
});

describe('Card — contenu par props', () => {
  it('rend titre, description, action et pied dans les zones de l’API composée', () => {
    const { container } = renderCard({ action: <button>Menu</button>, footer: <span>Pied</span> });
    expect(container.querySelector('[data-slot="card-header"]')).toBeInTheDocument();
    expect(container.querySelector('[data-slot="card-title"]')).toHaveTextContent('Titre');
    expect(container.querySelector('[data-slot="card-description"]')?.tagName).toBe('P');
    expect(container.querySelector('[data-slot="card-action"]')).toContainElement(screen.getByText('Menu'));
    expect(container.querySelector('[data-slot="card-footer"]')).toHaveTextContent('Pied');
  });

  it('sans title/description/action : pas d’en-tête', () => {
    const { container } = render(<Card>seul</Card>);
    expect(container.querySelector('[data-slot="card-header"]')).toBeNull();
    expect(container.querySelector('[data-slot="card-footer"]')).toBeNull();
  });

  it('titleAs change la balise du titre', () => {
    renderCard({ titleAs: 'h2' });
    expect(screen.getByRole('heading', { level: 2, name: 'Titre' })).toBeInTheDocument();
  });

  it('title / description acceptent un ReactNode', () => {
    renderCard({ title: <em data-testid="t">riche</em>, description: <strong data-testid="d">gras</strong> });
    expect(screen.getByTestId('t')).toBeInTheDocument();
    expect(screen.getByTestId('d')).toBeInTheDocument();
  });

  it('contentClassName / contentStyle visent le conteneur interne, pas le cadre', () => {
    const { container } = renderCard({ contentClassName: 'pc', contentStyle: { color: 'red' } });
    const body = container.querySelector<HTMLElement>('[data-slot="card-body"]')!;
    expect(body).toHaveClass('pc');
    expect(body).toHaveStyle({ color: 'red' });
    expect(root(container)).not.toHaveClass('pc');
  });

  it('headerClassName, titleClassName, descriptionClassName, footerClassName', () => {
    const { container } = renderCard({
      footer: 'x',
      headerClassName: 'h1c',
      titleClassName: 't1c',
      descriptionClassName: 'd1c',
      footerClassName: 'f1c',
    });
    expect(container.querySelector('[data-slot="card-header"]')).toHaveClass('h1c');
    expect(container.querySelector('[data-slot="card-title"]')).toHaveClass('t1c');
    expect(container.querySelector('[data-slot="card-description"]')).toHaveClass('d1c');
    expect(container.querySelector('[data-slot="card-footer"]')).toHaveClass('f1c');
  });
});

describe('Card — configuration → variables CSS', () => {
  const vars = (props: Partial<CardProps>) => root(renderCard(props).container).style;

  it('ne pose aucune variable sans réglage (le CSS porte les défauts)', () => {
    expect(root(renderCard().container).getAttribute('style') ?? '').toBe('');
  });

  it('radius : jeton, longueur, nombre', () => {
    expect(vars({ radius: 'xl' }).getPropertyValue('--egen-card-radius')).toContain('--radius-xl');
    expect(vars({ radius: 'full' }).getPropertyValue('--egen-card-radius')).toContain('--radius-full');
    expect(vars({ radius: '12px' }).getPropertyValue('--egen-card-radius')).toBe('12px');
    expect(vars({ radius: 20 }).getPropertyValue('--egen-card-radius')).toBe('20px');
    expect(vars({ radius: 'none' }).getPropertyValue('--egen-card-radius')).toBe('0px');
  });

  it('padding : échelle, longueur, nombre, objet {x,y}', () => {
    const lg = vars({ padding: 'lg' });
    expect(lg.getPropertyValue('--egen-card-px')).toBe('2rem');
    expect(lg.getPropertyValue('--egen-card-py')).toBe('2rem');
    expect(vars({ padding: 10 }).getPropertyValue('--egen-card-px')).toBe('10px');
    const xy = vars({ padding: { x: 'sm', y: '3rem' } });
    expect(xy.getPropertyValue('--egen-card-px')).toBe('1rem');
    expect(xy.getPropertyValue('--egen-card-py')).toBe('3rem');
    expect(vars({ padding: { x: 'none' } }).getPropertyValue('--egen-card-py')).toBe('');
  });

  it('gap, borderColor, background, accent, dotsColor, blur, duration', () => {
    const s = vars({
      gap: 'xs',
      borderColor: '#f00',
      background: '#0f0',
      accent: '#00f',
      dotsColor: '#ff0',
      blur: 20,
      duration: 350,
    });
    expect(s.getPropertyValue('--egen-card-gap')).toBe('0.5rem');
    expect(s.getPropertyValue('--egen-card-border')).toBe('#f00');
    expect(s.getPropertyValue('--egen-card-bg')).toBe('#0f0');
    expect(s.getPropertyValue('--egen-card-glass-bg')).toBe('#0f0');
    expect(s.getPropertyValue('--egen-card-accent')).toBe('#00f');
    expect(s.getPropertyValue('--egen-card-dots')).toBe('#ff0');
    expect(s.getPropertyValue('--egen-card-blur')).toBe('20px');
    expect(s.getPropertyValue('--egen-card-duration')).toBe('350ms');
  });

  it('bordered={false} met la largeur de bordure à 0', () => {
    expect(vars({ bordered: false }).getPropertyValue('--egen-card-border-w')).toBe('0px');
  });

  it('le style utilisateur est fusionné et prioritaire', () => {
    const el = root(
      renderCard({ radius: 'xl', style: { '--egen-card-radius': '3px', margin: 4 } as React.CSSProperties }).container,
    );
    expect(el.style.getPropertyValue('--egen-card-radius')).toBe('3px');
    expect(el).toHaveStyle({ margin: '4px' });
  });
});

describe('Card — attributs d’état et de comportement', () => {
  it('valeurs par défaut', () => {
    const { container } = renderCard();
    const el = root(container);
    expect(el).toHaveAttribute('data-variant', 'default');
    expect(el).toHaveAttribute('data-full-width', 'true');
    for (const a of [
      'data-size',
      'data-elevation',
      'data-hover',
      'data-pressable',
      'data-selected',
      'data-disabled',
      'data-appear',
    ]) {
      expect(el).not.toHaveAttribute(a);
    }
    expect(el).not.toHaveAttribute('aria-busy');
  });

  it('reflète size, elevation, hover, appear, pressable, selected', () => {
    const { container } = renderCard({
      size: 'lg',
      elevation: 'md',
      hover: 'lift',
      appear: 'rise',
      pressable: true,
      selected: true,
    });
    const el = root(container);
    expect(el).toHaveAttribute('data-size', 'lg');
    expect(el).toHaveAttribute('data-elevation', 'md');
    expect(el).toHaveAttribute('data-hover', 'lift');
    expect(el).toHaveAttribute('data-appear', 'rise');
    expect(el).toHaveAttribute('data-pressable', 'true');
    expect(el).toHaveAttribute('data-selected', 'true');
  });

  it('fullWidth={false} retire la largeur pleine', () => {
    expect(root(renderCard({ fullWidth: false }).container)).not.toHaveAttribute('data-full-width');
  });

  it('disabled : data + aria-disabled', () => {
    const el = root(renderCard({ disabled: true }).container);
    expect(el).toHaveAttribute('data-disabled', 'true');
    expect(el).toHaveAttribute('aria-disabled', 'true');
  });

  it('loading : aria-busy, voile et contenu atténué', () => {
    const { container } = renderCard({ loading: true });
    expect(root(container)).toHaveAttribute('aria-busy', 'true');
    expect(container.querySelector('.egen-card__loading')).toBeInTheDocument();
    expect(container.querySelector('[data-slot="card-body"]')).toHaveAttribute('data-loading', 'true');
  });

  it('layout row et align se posent sur le conteneur de contenu (sans fuite vers les cartes imbriquées)', () => {
    const { container } = renderCard({ layout: 'row', align: 'center' });
    const body = container.querySelector('[data-slot="card-body"]')!;
    expect(body).toHaveAttribute('data-layout', 'row');
    expect(body).toHaveAttribute('data-align', 'center');
    expect(root(container)).not.toHaveAttribute('data-layout');
  });

  it.each(['section', 'article', 'aside', 'li'] as const)('as="%s" change la balise', (as) => {
    const { container } = renderCard({ as });
    expect(root(container).tagName).toBe(as.toUpperCase());
  });

  it('transmet ref, className, onClick et les attributs natifs', () => {
    const ref = React.createRef<HTMLDivElement>();
    const onClick = vi.fn();
    const { container } = render(
      <Card ref={ref} className="w-[350px] custom" onClick={onClick} data-testid="c" aria-label="carte">
        x
      </Card>,
    );
    expect(ref.current).toBe(root(container));
    expect(root(container)).toHaveClass('egen-card', 'w-[350px]', 'custom');
    fireEvent.click(screen.getByTestId('c'));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('carte')).toBeInTheDocument();
  });

  it('size="icon" sur mirror : tuile compacte', () => {
    const { container } = renderCard({ variant: 'mirror', size: 'icon', title: undefined, description: undefined });
    expect(root(container)).toHaveAttribute('data-size', 'icon');
    expect(container.querySelector('.egen-card__mirror-surface')).toBeInTheDocument();
  });
});

describe('Card — API composée (compatibilité)', () => {
  it('conserve CardHeader, CardTitle, CardDescription, CardAction, CardContent, CardFooter', () => {
    const { container } = render(
      <Card>
        <CardHeader className="border-b">
          <CardTitle>T</CardTitle>
          <CardDescription>D</CardDescription>
          <CardAction>A</CardAction>
        </CardHeader>
        <CardContent className="p-0">C</CardContent>
        <CardFooter className="border-t">F</CardFooter>
      </Card>,
    );
    for (const slot of [
      'card-header',
      'card-title',
      'card-description',
      'card-action',
      'card-content',
      'card-footer',
    ]) {
      expect(container.querySelector(`[data-slot="${slot}"]`)).toBeInTheDocument();
    }
    // les classes du consommateur (p-0, border-b…) restent posées : elles priment sur le CSS (:where)
    expect(container.querySelector('[data-slot="card-content"]')).toHaveClass('p-0');
    expect(container.querySelector('[data-slot="card-header"]')).toHaveClass('border-b');
    expect(container.querySelector('[data-slot="card-footer"]')).toHaveClass('border-t');
  });

  it('CardTitle et CardDescription acceptent `as`', () => {
    render(
      <Card>
        <CardTitle as="h2">Titre h2</CardTitle>
        <CardDescription as="p">desc</CardDescription>
      </Card>,
    );
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Titre h2');
    expect(screen.getByText('desc').tagName).toBe('P');
  });

  it('CardTitle est un div par défaut (comportement d’origine)', () => {
    const { container } = render(<CardTitle>x</CardTitle>);
    expect(container.firstElementChild?.tagName).toBe('DIV');
  });

  it('DecoratedCard est le même composant que Card', () => {
    expect(DecoratedCard).toBe(Card);
  });
});

describe('Card — feuille de style', () => {
  const css = () => {
    renderCard();
    return document.getElementById('egen-card-styles')!.textContent!;
  };

  it('est injectée une seule fois', () => {
    renderCard();
    renderCard();
    expect(document.querySelectorAll('#egen-card-styles')).toHaveLength(1);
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

  it("donne à l'en-tête l'espace restant en disposition row (conteneur de requêtes de largeur intrinsèque nulle)", () => {
    expect(css()).toContain("[data-layout='row'] > [data-slot='card-header']");
  });

  it("la variante default consomme la chaîne de tokens d'ombre composant → sémantique → échelle", () => {
    expect(css()).toContain('var(--component-card-shadow, var(--shadow-component-card, var(--shadow-sm, none)))');
  });

  it('couvre les 10 variantes', () => {
    const sheet = css();
    for (const v of cardVariantNames) expect(sheet).toContain(`data-variant='${v}'`);
  });
});
