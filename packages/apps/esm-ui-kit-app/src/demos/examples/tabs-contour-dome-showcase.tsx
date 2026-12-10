'use client';

import * as React from 'react';
import { BookOpenIcon, CodeIcon, HelpCircleIcon, HomeIcon, PaletteIcon } from 'lucide-react';

import {
  TabsContourDome,
  useSectionSpy,
  type TabsContourDomeProps,
  type TabsContourItem,
} from '@egen-civitas/ui-kit/components/ui/tabs-contour-dome';

// =============================================================================
//  TabsContourDomeShowcase — démo pilotable par props de « Tabs Contour Dome »
//
//  Sert la vitrine du kit (esm-ui-kit-app) : toutes les props de la barre sont
//  passées à plat (JSON-compatibles) pour l'atelier, plus quelques réglages de
//  démo (`demo`, `backdrop`, `icons`, `withBadge`, `count`).
//   · demo="bar"  : la barre seule sur un fond coloré (le verre en a besoin).
//   · demo="page" : un conteneur qui défile, avec `useSectionSpy` : prouve le
//     sticky (la barre reste collée) et le suivi de section.
// =============================================================================

const BACKDROPS = {
  none: undefined,
  aurora: 'linear-gradient(135deg, #38bdf8 0%, #a78bfa 45%, #f472b6 100%)',
  sunset: 'linear-gradient(135deg, #fb923c 0%, #f43f5e 55%, #7c3aed 100%)',
  lagoon: 'linear-gradient(135deg, #34d399 0%, #06b6d4 50%, #3b82f6 100%)',
  night: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 55%, #0e7490 100%)',
} as const;

type ShowcaseBackdrop = keyof typeof BACKDROPS;

const SAMPLE = [
  { id: 'overview', label: 'Aperçu', Icon: HomeIcon },
  { id: 'usage', label: 'Usage', Icon: BookOpenIcon },
  { id: 'api', label: 'API', Icon: CodeIcon },
  { id: 'themes', label: 'Thèmes', Icon: PaletteIcon },
  { id: 'faq', label: 'FAQ', Icon: HelpCircleIcon },
] as const;

export type TabsContourDomeShowcaseProps = Omit<
  TabsContourDomeProps,
  'items' | 'activeId' | 'defaultActiveId' | 'onActiveChange' | 'onNavigate'
> & {
  /** `bar` : la barre seule ; `page` : conteneur qui défile (sticky + suivi de section). */
  demo?: 'bar' | 'page';
  /** Fond coloré derrière la barre (le verre en a besoin). */
  backdrop?: ShowcaseBackdrop;
  /** Affiche une icône au-dessus de chaque libellé. */
  icons?: boolean;
  /** Ajoute une pastille « mis à jour » sur un élément. */
  withBadge?: boolean;
  /** Nombre d'éléments (1 à 12) : au-delà de la place disponible, la barre défile. */
  count?: number;
};

const EXTRA = ['Guides', 'Exemples', 'Blocs', 'Journal', 'Équipe', 'Contact', 'Légal'];

function useItems(prefix: string, icons: boolean, withBadge: boolean, count: number) {
  return React.useMemo<TabsContourItem[]>(() => {
    const total = Math.max(1, Math.min(12, Math.round(count)));
    return Array.from({ length: total }, (_, i) => {
      const base = SAMPLE[i];
      const id = `${prefix}-${base ? base.id : `extra-${i}`}`;
      const label = base ? base.label : (EXTRA[i - SAMPLE.length] ?? `Section ${i + 1}`);
      const Icon = base ? base.Icon : HelpCircleIcon;
      return {
        id,
        label,
        href: `#${id}`,
        icon: icons ? <Icon /> : undefined,
        badge: withBadge && i === 2 ? 'mis à jour cette semaine' : undefined,
      };
    });
  }, [prefix, icons, withBadge, count]);
}

function PageDemo(
  props: Omit<TabsContourDomeShowcaseProps, 'demo' | 'backdrop' | 'icons' | 'withBadge' | 'count'> & {
    items: TabsContourItem[];
  },
) {
  const { items, orientation, ...rest } = props;
  const scroller = React.useRef<HTMLDivElement>(null);
  const [active, goTo] = useSectionSpy(
    items.map((item) => item.id),
    { root: scroller, offset: 90 },
  );
  const vertical = orientation === 'vertical';
  return (
    <div
      ref={scroller}
      className={`relative overflow-auto rounded-xl border bg-background ${vertical ? 'flex h-[26rem] gap-4 p-3' : 'h-72 p-3'}`}
    >
      <TabsContourDome
        {...rest}
        orientation={orientation}
        items={items}
        activeId={active}
        stickyOffset={rest.stickyOffset ?? 8}
        onNavigate={(item, event) => {
          event.preventDefault();
          goTo(item.id);
        }}
      />
      <div className={vertical ? 'min-w-0 flex-1' : 'mt-3'}>
        {items.map((item) => (
          <section key={item.id} id={item.id} className="mb-3 h-52 rounded-lg border bg-card p-4 text-sm">
            <p className="font-medium">{item.label}</p>
            <p className="mt-1 text-muted-foreground">
              Faites défiler : la barre reste collée et le dôme suit la section en vue.
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}

export function TabsContourDomeShowcase({
  demo = 'bar',
  backdrop = 'aurora',
  icons = false,
  withBadge = false,
  count = 5,
  ...barProps
}: TabsContourDomeShowcaseProps) {
  const prefix = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const items = useItems(prefix, icons, withBadge, count);

  if (demo === 'page') return <PageDemo {...barProps} items={items} />;

  const bg = BACKDROPS[backdrop];
  const vertical = barProps.orientation === 'vertical';
  return (
    <div
      className={`w-full max-w-xl rounded-xl p-6 ${vertical ? 'flex items-start' : ''}`}
      style={bg ? { backgroundImage: bg, backgroundSize: 'cover' } : undefined}
    >
      <TabsContourDome
        {...barProps}
        items={items}
        defaultActiveId={items[0]?.id}
        onNavigate={(_item, event) => event.preventDefault()}
      />
    </div>
  );
}

export default TabsContourDomeShowcase;
