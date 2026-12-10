'use client';

import * as React from 'react';
import { BarChart3Icon, SettingsIcon, UserIcon } from 'lucide-react';

import {
  TabsIconExpand,
  tabsIconExpandDefaultItems,
  type TabsIconExpandItem,
  type TabsIconExpandProps,
} from '@egen-civitas/ui-kit/components/ui/tabs-icon-expand';

// =============================================================================
//  TabsIconExpandShowcase — démo pilotable par props de « Tabs Icon Expand »
//
//  Sert la vitrine du kit (esm-ui-kit-app) : toutes les props du composant sont
//  passées à plat (JSON-compatibles) pour l'atelier, plus quelques réglages de
//  démo (`count`, `withBadge`, `withContent`, `panelHeight`, `framed`).
// =============================================================================

const EXTRA: Array<Pick<TabsIconExpandItem, 'value' | 'label' | 'icon'>> = [
  { value: 'Profile', label: 'Profile', icon: UserIcon },
  { value: 'Stats', label: 'Stats', icon: BarChart3Icon },
  { value: 'Settings', label: 'Settings', icon: SettingsIcon },
];

const SAMPLE = [...tabsIconExpandDefaultItems, ...EXTRA];

export type TabsIconExpandShowcaseProps = Omit<TabsIconExpandProps, 'items' | 'children'> & {
  /** Nombre d'onglets (1 à 6). */
  count?: number;
  /** Ajoute une pastille de notification sur le deuxième onglet (compteur) et le troisième (point). */
  withBadge?: boolean;
  /** Affiche un panneau de contenu sous (ou à côté de) la liste. */
  withContent?: boolean;
  /** Hauteur minimale des panneaux (px) : simule un contenu long. Active un conteneur qui défile pour éprouver le sticky. */
  panelHeight?: number;
  /** Place la démo dans un cadre arrondi. */
  framed?: boolean;
};

export function TabsIconExpandShowcase({
  count = 3,
  withBadge = false,
  withContent = true,
  panelHeight,
  framed = true,
  ...props
}: TabsIconExpandShowcaseProps) {
  const items = React.useMemo<TabsIconExpandItem[]>(
    () =>
      SAMPLE.slice(0, Math.max(1, Math.min(6, Math.round(count)))).map((item, i) => ({
        ...item,
        badge: withBadge ? (i === 1 ? 3 : i === 2 ? true : undefined) : undefined,
        content: withContent ? (
          <div
            className="rounded-lg border bg-card p-4 text-sm"
            style={panelHeight ? { minHeight: panelHeight } : undefined}
          >
            <p className="font-medium">{item.label}</p>
            <p className="mt-1 text-muted-foreground">Contenu de l’onglet « {item.label} ».</p>
          </div>
        ) : undefined,
      })),
    [count, withBadge, withContent, panelHeight],
  );

  const scrolls = panelHeight !== undefined;
  const vertical = props.orientation === 'vertical';
  return (
    <div
      className={`w-full max-w-xl ${framed ? 'rounded-xl border bg-background p-4' : ''} ${
        scrolls ? 'h-72 overflow-auto' : ''
      } ${vertical ? '[&>[data-slot=tabs-icon-expand]]:items-start' : ''}`}
    >
      <TabsIconExpand {...props} items={items} listLabel={props.listLabel ?? 'Exemple'} />
    </div>
  );
}

export default TabsIconExpandShowcase;
