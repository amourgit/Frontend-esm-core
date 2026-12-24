import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MotionGlobalConfig } from 'motion/react';
import { type AssignedExtension } from '@egen-civitas/esm-extensions';
import { navigate } from '@egen-civitas/esm-navigation';
import { useAssignedExtensions } from '@egen-civitas/esm-react-utils';
import { SectionNavPanel, type SectionNavNode } from './section-nav-panel.component';

vi.mock('@egen-civitas/esm-navigation', () => ({ navigate: vi.fn() }));

MotionGlobalConfig.skipAnimations = true;

function entry(name: string, meta: Record<string, unknown>): AssignedExtension {
  return { id: name, name, moduleName: '@egen/esm-informations-app', meta, config: null };
}

const nav = (route: string) => ({ section: 'informations', route, label: route, workspaces: ['intranet'] });

function goTo(path: string) {
  window.history.pushState({}, '', `/egen/${path}`);
  act(() => {
    window.dispatchEvent(new Event('single-spa:routing-event'));
  });
}

beforeEach(() => {
  window.localStorage.clear();
  window.history.pushState({}, '', '/egen/informations/news');
  vi.mocked(useAssignedExtensions).mockReturnValue([
    entry('news-1', {
      ...nav('informations/news'),
      group: 'news',
      groupLabel: 'News',
      label: 'À la Une',
      icon: 'Star',
    }),
    entry('news-2', { ...nav('informations/news'), group: 'news', groupLabel: 'News', label: 'Articles' }),
    entry('annonces-1', {
      ...nav('informations/annonces'),
      group: 'annonces',
      groupLabel: 'Annonces',
      label: 'Salle des Annonces',
    }),
    entry('broken', { section: 'informations', label: 'Sans route' }),
  ]);
});

describe('SectionNavPanel — dérivation depuis le slot (legacy)', () => {
  it('liste les sections de la section courante avec les items de la section ouverte', () => {
    render(<SectionNavPanel section="informations" />);
    // La route active est dans `news` : cette section est ouverte.
    expect(screen.getByRole('button', { name: 'News' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'Annonces' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('button', { name: 'À la Une' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Articles' })).toBeInTheDocument();
    // La section fermée ne rend pas ses items.
    expect(screen.queryByRole('button', { name: 'Salle des Annonces' })).not.toBeInTheDocument();
  });

  it('n’affiche rien quand la section n’a aucune sous-option ou que les meta sont invalides', () => {
    const { container } = render(<SectionNavPanel section="inconnue" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('ouvre une autre section au clic sur son titre, une seule à la fois', async () => {
    render(<SectionNavPanel section="informations" />);
    const annonces = screen.getByRole('button', { name: 'Annonces' });
    fireEvent.click(annonces);
    expect(annonces).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'News' })).toHaveAttribute('aria-expanded', 'false');
    expect(await screen.findByRole('button', { name: 'Salle des Annonces' })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('button', { name: 'À la Une' })).not.toBeInTheDocument());
  });

  it('ne lit plus l’ancien slot `topbar-level2-nav`', () => {
    vi.mocked(useAssignedExtensions).mockImplementation((slot: string) =>
      slot === 'topbar-nav-slot'
        ? [entry('neuf', { ...nav('informations/a'), label: 'Nouveau', group: 'g', groupLabel: 'Groupe' })]
        : slot === 'topbar-level2-nav'
          ? [entry('ancien', { ...nav('informations/b'), label: 'Ancien' })]
          : [],
    );
    render(<SectionNavPanel section="informations" />);
    expect(screen.getByRole('button', { name: 'Groupe' })).toBeInTheDocument();
    expect(screen.queryByText('Ancien')).not.toBeInTheDocument();
  });

  it('un clic sur un item navigue vers sa route', async () => {
    render(<SectionNavPanel section="informations" />);
    fireEvent.click(screen.getByRole('button', { name: 'Annonces' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Salle des Annonces' }));
    expect(navigate).toHaveBeenCalledWith({ to: '${egenSpaBase}/informations/annonces' });
  });

  it('marque l’item actif selon la route, y compris après un changement de route', async () => {
    render(<SectionNavPanel section="informations" />);
    expect(screen.getByRole('button', { name: 'À la Une' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Articles' })).not.toHaveAttribute('aria-current');
    goTo('informations/annonces');
    // La section `annonces` s'ouvre automatiquement et son item est actif.
    expect(await screen.findByRole('button', { name: 'Salle des Annonces' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Annonces' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('à route égale, l’item cliqué est l’item actif', () => {
    render(<SectionNavPanel section="informations" />);
    fireEvent.click(screen.getByRole('button', { name: 'Articles' }));
    expect(screen.getByRole('button', { name: 'Articles' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'À la Une' })).not.toHaveAttribute('aria-current');
  });
});

describe('SectionNavPanel — arbre fourni par l’app (tree)', () => {
  const tree: SectionNavNode[] = [
    {
      key: 'domaine',
      label: 'Domaine A',
      description: 'Description du domaine',
      children: [
        {
          key: 'sous-groupe',
          label: 'Sous-groupe',
          children: [
            { key: 'page-1', label: 'Page Un', route: 'informations/page-1', icon: 'Star' },
            { key: 'page-2', label: 'Page Deux', route: 'informations/page-2' },
            {
              key: 'sous-sous-groupe',
              label: 'Sous-sous-groupe',
              children: [{ key: 'page-4', label: 'Page Quatre', route: 'informations/page-4' }],
            },
          ],
        },
        { key: 'page-3', label: 'Page Trois', route: 'informations/page-3', badge: 7 },
        { key: 'vide', label: 'Bientôt disponible' },
      ],
    },
    { key: 'seul', label: 'Groupe seul', route: 'informations/seul' },
  ];

  it('rend l’arborescence à toute profondeur : parents avec chevron, feuilles indentées', () => {
    window.history.pushState({}, '', '/egen/informations');
    render(<SectionNavPanel section="informations" tree={tree} moduleName="@egen/esm-informations-app" />);

    expect(screen.getByRole('button', { name: 'Domaine A' })).toHaveAttribute('aria-expanded', 'true');
    // Les nœuds intermédiaires sont des parents repliables, dépliés par défaut.
    const sousGroupe = screen.getByRole('button', { name: /Sous-groupe/ });
    expect(sousGroupe).toHaveAttribute('aria-expanded', 'true');
    const sousSousGroupe = screen.getByRole('button', { name: /Sous-sous-groupe/ });
    expect(sousSousGroupe).toHaveAttribute('aria-expanded', 'true');
    // Feuilles à tous les niveaux, jusqu’au plus profond.
    for (const label of ['Page Un', 'Page Deux', 'Page Trois', 'Page Quatre']) {
      expect(screen.getByRole('button', { name: new RegExp(label) })).toBeInTheDocument();
    }
    // Feuille sans route : affichée mais non cliquable.
    expect(screen.getByText('Bientôt disponible')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Bientôt disponible' })).not.toBeInTheDocument();
    // Badge de la feuille.
    expect(screen.getByText('7')).toBeInTheDocument();
    // Nœud racine sans enfants mais avec route : titre de section navigable.
    expect(screen.getByRole('button', { name: 'Groupe seul' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Groupe seul' })).not.toHaveAttribute('aria-expanded');
    // Les feuilles profondes sont plus indentées que les items directs.
    expect(screen.getByRole('button', { name: /Page Quatre/ })).toHaveStyle({ paddingLeft: '78px' });
    expect(screen.getByRole('button', { name: /Page Trois/ })).toHaveStyle({ paddingLeft: '30px' });
  });

  it('replie et déplie un parent sans perdre les autres niveaux', () => {
    window.history.pushState({}, '', '/egen/informations');
    render(<SectionNavPanel section="informations" tree={tree} moduleName="@egen/esm-informations-app" />);

    const sousGroupe = screen.getByRole('button', { name: /Sous-groupe/ });
    fireEvent.click(sousGroupe);
    expect(sousGroupe).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: 'Page Un' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Page Quatre' })).not.toBeInTheDocument();
    // Les items hors de ce parent restent visibles.
    expect(screen.getByRole('button', { name: /Page Trois/ })).toBeInTheDocument();
    expect(screen.getByText('Bientôt disponible')).toBeInTheDocument();

    fireEvent.click(sousGroupe);
    expect(sousGroupe).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'Page Un' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Page Quatre' })).toBeInTheDocument();
  });

  it('navigue au clic sur un item et sur une section-feuille', async () => {
    window.history.pushState({}, '', '/egen/informations');
    render(<SectionNavPanel section="informations" tree={tree} moduleName="@egen/esm-informations-app" />);

    fireEvent.click(screen.getByRole('button', { name: 'Groupe seul' }));
    expect(navigate).toHaveBeenCalledWith({ to: '${egenSpaBase}/informations/seul' });

    fireEvent.click(screen.getByRole('button', { name: /Page Un/ }));
    expect(navigate).toHaveBeenCalledWith({ to: '${egenSpaBase}/informations/page-1' });
  });

  it('ouvre la section contenant la feuille active', async () => {
    window.history.pushState({}, '', '/egen/informations/page-2');
    render(<SectionNavPanel section="informations" tree={tree} moduleName="@egen/esm-informations-app" />);
    expect(screen.getByRole('button', { name: 'Page Deux' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Domaine A' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('le tree prime sur la dérivation du slot', () => {
    window.history.pushState({}, '', '/egen/informations');
    render(<SectionNavPanel section="informations" tree={tree} moduleName="@egen/esm-informations-app" />);
    expect(screen.queryByText('À la Une')).not.toBeInTheDocument();
    expect(screen.queryByText('Salle des Annonces')).not.toBeInTheDocument();
    expect(screen.queryByText('News')).not.toBeInTheDocument();
  });
});
