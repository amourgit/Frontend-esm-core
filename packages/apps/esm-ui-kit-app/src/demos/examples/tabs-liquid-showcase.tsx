'use client';

import * as React from 'react';
import {
  BellIcon,
  DropletsIcon,
  HomeIcon,
  SendIcon,
  SettingsIcon,
  SparklesIcon,
  UserIcon,
  WavesIcon,
} from 'lucide-react';

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  type TabsContentAnimation,
  type TabsFx,
  type TabsListProps,
} from '@egen-civitas/ui-kit/components/ui/tabs';

// =============================================================================
//  TabsLiquidShowcase — démo pilotable par props de « Liquid Waterline »
//
//  Sert la vitrine du kit (esm-ui-kit-app) : toutes les props de TabsList sont
//  passées à plat (JSON-compatibles) pour l'atelier, plus quelques réglages de
//  démo (`items`, `orientation`, `contentAnimation`…). La liste n'est montée
//  que lorsqu'elle est visible : chaque pilule ouvre un contexte WebGL et les
//  navigateurs en plafonnent le nombre (~16).
// =============================================================================

const ICONS = {
  home: HomeIcon,
  bell: BellIcon,
  send: SendIcon,
  user: UserIcon,
  settings: SettingsIcon,
  sparkles: SparklesIcon,
  droplets: DropletsIcon,
  waves: WavesIcon,
} as const;

type ShowcaseIcon = keyof typeof ICONS;

export interface TabsShowcaseItem {
  value: string;
  label: string;
  /** Nom d'icône lucide parmi : home, bell, send, user, settings, sparkles, droplets, waves. */
  icon?: ShowcaseIcon;
  /** Scène icône du trigger (pop, drop, spin, glow, wave, plane, none). */
  fx?: TabsFx;
  description?: string;
}

export const DEFAULT_SHOWCASE_ITEMS: TabsShowcaseItem[] = [
  { value: 'home', label: 'Accueil', icon: 'home', fx: 'pop', description: 'Vue d’ensemble de votre espace.' },
  { value: 'alerts', label: 'Alertes', icon: 'bell', fx: 'drop', description: 'Ce qui demande votre attention.' },
  { value: 'messages', label: 'Messages', icon: 'send', fx: 'plane', description: 'Vos conversations récentes.' },
  { value: 'profile', label: 'Profil', icon: 'user', fx: 'spin', description: 'Vos informations personnelles.' },
  { value: 'settings', label: 'Réglages', icon: 'settings', fx: 'wave', description: 'Préférences de l’espace.' },
];

export type TabsLiquidShowcaseProps = Omit<TabsListProps, 'variant' | 'children' | 'ref'> & {
  /** Orientation du composant. */
  orientation?: 'horizontal' | 'vertical';
  /** Position de la liste par rapport au contenu. */
  listPosition?: 'start' | 'end';
  /** Animation d'entrée des panneaux. */
  contentAnimation?: TabsContentAnimation;
  /** Onglets de la démo (icône par nom, scène `fx` par onglet). */
  items?: TabsShowcaseItem[];
  /** Affiche les icônes (désactivé = labels seuls). */
  icons?: boolean;
  /** Onglet actif au départ. */
  defaultValue?: string;
  /** Ne monte la pilule que lorsqu'elle est visible. Défaut true. */
  lazy?: boolean;
  /** Hauteur minimale des panneaux (px) : simule un contenu long pour éprouver le sticky. */
  panelHeight?: number;
};

function useInView<T extends Element>(enabled: boolean) {
  const ref = React.useRef<T>(null);
  const [inView, setInView] = React.useState(!enabled || typeof IntersectionObserver === 'undefined');
  React.useEffect(() => {
    if (!enabled || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: '160px' });
    io.observe(el);
    return () => io.disconnect();
  }, [enabled]);
  return [ref, inView] as const;
}

export function TabsLiquidShowcase({
  orientation = 'horizontal',
  listPosition = 'start',
  contentAnimation = 'none',
  items = DEFAULT_SHOWCASE_ITEMS,
  icons = true,
  defaultValue,
  lazy = true,
  panelHeight,
  ...listProps
}: TabsLiquidShowcaseProps) {
  const [ref, inView] = useInView<HTMLDivElement>(lazy);
  const heightRef = React.useRef(0);
  const first = items[0]?.value;
  const vertical = orientation === 'vertical';

  React.useLayoutEffect(() => {
    if (inView && ref.current) heightRef.current = ref.current.offsetHeight;
  });

  return (
    <div
      ref={ref}
      className="w-full max-w-xl"
      style={!inView && heightRef.current ? { minHeight: heightRef.current } : undefined}
    >
      {inView && (
        <Tabs
          defaultValue={defaultValue ?? first}
          orientation={orientation}
          listPosition={listPosition}
          className={vertical ? 'gap-4' : undefined}
        >
          <TabsList {...listProps}>
            {items.map(({ value, label, icon, fx }) => {
              const Icon = icon && icons ? ICONS[icon] : null;
              return (
                <TabsTrigger key={value} value={value} fx={fx}>
                  {Icon && <Icon />}
                  {label}
                </TabsTrigger>
              );
            })}
          </TabsList>
          {items.map(({ value, label, description }) => (
            <TabsContent key={value} value={value} animation={contentAnimation}>
              <div
                className="rounded-lg border p-4 text-sm"
                style={panelHeight ? { minHeight: panelHeight } : undefined}
              >
                <p className="font-medium">{label}</p>
                {description && <p className="mt-1 text-muted-foreground">{description}</p>}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  );
}

export default TabsLiquidShowcase;
