'use client';

import * as React from 'react';
import {
  IconBrandChrome,
  IconBrandDiscord,
  IconBrandFacebook,
  IconBrandGithub,
  IconBrandGoogle,
  IconBrandInstagram,
  IconBrandLinkedin,
  IconBrandSpotify,
  IconBrandTiktok,
  IconBrandX,
  IconBrandYoutube,
  IconCode,
  IconMail,
  IconWorld,
} from '@tabler/icons-react';

import {
  GridMenu,
  GridMenuItem,
  GridMenuRow,
  type GridMenuItemDirection,
  type GridMenuItemFlip,
  type GridMenuItemHover,
  type GridMenuItemSize,
} from '@egen-civitas/ui-kit/components/grid/grid-menu';

// =============================================================================
//  GridMenuShowcase — démo pilotable par props de « GridMenu »
//
//  Sert la vitrine du kit (esm-ui-kit-app) : les réglages du menu et des items
//  sont passés à plat (JSON-compatibles) pour l'atelier ; `rows` décrit les
//  rangées de la démo (nombre de colonnes + items avec icône nommée).
// =============================================================================

const ICONS = {
  mail: IconMail,
  github: IconBrandGithub,
  x: IconBrandX,
  linkedin: IconBrandLinkedin,
  instagram: IconBrandInstagram,
  facebook: IconBrandFacebook,
  discord: IconBrandDiscord,
  code: IconCode,
  globe: IconWorld,
  youtube: IconBrandYoutube,
  chrome: IconBrandChrome,
  google: IconBrandGoogle,
  tiktok: IconBrandTiktok,
  spotify: IconBrandSpotify,
} as const;

export type GridMenuShowcaseIcon = keyof typeof ICONS;

export interface GridMenuShowcaseItem {
  /** Nom accessible de la case (aria-label). */
  label: string;
  /** Légende sous le glyphe. */
  caption?: string;
  /** Icône parmi : mail, github, x, linkedin, instagram, facebook, discord, code, globe, youtube, chrome, google, tiktok, spotify. */
  icon?: GridMenuShowcaseIcon;
  /** Logo image (URL) — remplace l'icône. */
  imgSrc?: string;
  imgAlt?: string;
  href?: string;
  flip?: GridMenuItemFlip;
  hover?: GridMenuItemHover;
  direction?: GridMenuItemDirection;
  disabled?: boolean;
}

export interface GridMenuShowcaseRow {
  /** Colonnes de la rangée (défaut : auto). */
  columns?: number | 'auto';
  items: GridMenuShowcaseItem[];
}

export interface GridMenuShowcaseProps {
  /** Cadre bordé (défaut) ou nu. */
  variant?: 'default' | 'plain';
  /** Filets de séparation (défaut) ou tuiles espacées. */
  divided?: boolean;
  size?: GridMenuItemSize;
  flip?: GridMenuItemFlip;
  hover?: GridMenuItemHover;
  direction?: GridMenuItemDirection;
  /** Rangées de la démo. */
  rows?: GridMenuShowcaseRow[];
  className?: string;
}

export const DEFAULT_GRID_MENU_ROWS: GridMenuShowcaseRow[] = [
  {
    columns: 2,
    items: [
      { label: 'Gmail', icon: 'mail', href: 'https://mail.google.com' },
      { label: 'GitHub', icon: 'github', href: 'https://github.com' },
    ],
  },
  {
    columns: 4,
    items: [
      { label: 'X (Twitter)', icon: 'x', href: 'https://x.com' },
      { label: 'LinkedIn', icon: 'linkedin', href: 'https://linkedin.com' },
      { label: 'Instagram', icon: 'instagram', href: 'https://instagram.com' },
      { label: 'Facebook', icon: 'facebook', href: 'https://facebook.com' },
    ],
  },
  {
    columns: 3,
    items: [
      { label: 'Discord', icon: 'discord', href: 'https://discord.com' },
      { label: 'Documentation', icon: 'code', href: 'https://react.dev' },
      { label: 'Site web', icon: 'globe', href: 'https://example.com' },
    ],
  },
];

export function GridMenuShowcase({
  variant = 'default',
  divided = true,
  size,
  flip,
  hover,
  direction,
  rows = DEFAULT_GRID_MENU_ROWS,
  className,
}: GridMenuShowcaseProps) {
  return (
    <GridMenu
      variant={variant}
      divided={divided}
      size={size}
      flip={flip}
      hover={hover}
      direction={direction}
      className={className}
    >
      {rows.map((row, rowIndex) => (
        <GridMenuRow key={rowIndex} columns={row.columns}>
          {row.items.map((item, itemIndex) => {
            const Icon = item.icon ? ICONS[item.icon] : undefined;
            return (
              <GridMenuItem
                key={itemIndex}
                icon={Icon}
                imgSrc={item.imgSrc}
                imgAlt={item.imgAlt}
                label={item.label}
                caption={item.caption}
                href={item.href}
                flip={item.flip}
                hover={item.hover}
                direction={item.direction}
                disabled={item.disabled}
              />
            );
          })}
        </GridMenuRow>
      ))}
    </GridMenu>
  );
}

export default GridMenuShowcase;
