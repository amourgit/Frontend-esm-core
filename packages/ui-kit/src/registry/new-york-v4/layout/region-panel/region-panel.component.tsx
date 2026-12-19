/** @module @category Layout */
import React from 'react';
import { Region, RegionItem, type RegionSettings } from '@egen-civitas/esm-regions';
import type { RegionCardAction } from '../region-card';

const COLUMN = { mode: 'flex', direction: 'column' } as const;

export interface RegionPanelProps {
  /** Préfixe des régions du panneau (`<id>.entete`, `<id>.corps`, `<id>.pied`). Unique dans l'application. */
  id: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Côté de la page contre lequel le panneau s'appuie : il porte alors un filet de ce côté. */
  side?: 'left' | 'right';
  children?: React.ReactNode;
  /** Boutons du pied : ils se réordonnent dans `<id>.pied` mais n'en sortent pas. */
  actions?: readonly RegionCardAction[];
  settings?: RegionSettings;
}

/**
 * Un panneau latéral en zones : en-tête, corps (qui occupe la place restante et défile) et pied d'actions. Le panneau est un
 * bloc, son pied en est un à son tour : le contenu se réorganise dedans sans jamais en sortir.
 */
export const RegionPanel: React.FC<RegionPanelProps> = ({
  id,
  title,
  description,
  side = 'right',
  children,
  actions,
  settings,
}) => (
  <Region
    id={id}
    settings={{
      layout: { ...COLUMN, gap: '1rem' },
      appearance: {
        padding: '1rem',
        css: {
          background: 'var(--background)',
          [side === 'left' ? 'border-right' : 'border-left']: '1px solid var(--border)',
        },
      },
      size: { height: '100%' },
      ...settings,
      rules: { ...settings?.rules, block: true },
    }}
  >
    {(title || description) && (
      <Region id={`${id}.entete`} settings={{ layout: { ...COLUMN, gap: '0.25rem' }, size: { shrink: 0 } }}>
        {title && (
          <RegionItem id={`${id}.titre`} label="Titre">
            <h3 className="leading-none font-semibold">{title}</h3>
          </RegionItem>
        )}
        {description && (
          <RegionItem id={`${id}.description`} label="Description">
            <p className="text-muted-foreground text-sm">{description}</p>
          </RegionItem>
        )}
      </Region>
    )}
    {children != null && (
      <Region id={`${id}.corps`} settings={{ size: { grow: 1 }, behavior: { overflow: 'auto' } }}>
        <RegionItem id={`${id}.contenu`} label="Contenu">
          {children}
        </RegionItem>
      </Region>
    )}
    {!!actions?.length && (
      <Region
        id={`${id}.pied`}
        settings={{
          layout: { mode: 'flex', direction: 'row', justify: 'flex-end', align: 'center', gap: '0.5rem' },
          size: { shrink: 0 },
          rules: { block: true },
        }}
      >
        {actions.map((action) => (
          <RegionItem key={action.id} id={action.id} label={action.id}>
            {action.content}
          </RegionItem>
        ))}
      </Region>
    )}
  </Region>
);
