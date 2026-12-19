/** @module @category Layout */
import React from 'react';
import { Region, RegionItem, RegionsProvider, getRegionSystem, type RegionSettings } from '@egen-civitas/esm-regions';

const COLUMN = { mode: 'flex', direction: 'column' } as const;

/** Cadre d'une carte, en réglages de région : thème, rayon et ombre du kit, rien de figé. */
const FRAME: RegionSettings = {
  layout: { ...COLUMN, gap: '1rem' },
  appearance: {
    padding: '1.5rem',
    radius: 'var(--radius-xl, 0.75rem)',
    shadow: 'var(--shadow-sm, none)',
    css: {
      background: 'var(--card)',
      color: 'var(--card-foreground, inherit)',
      border: '1px solid var(--border)',
    },
  },
};

export interface RegionCardAction {
  /** Identifiant stable : c'est lui que l'interface déplace, masque ou configure. */
  id: string;
  content: React.ReactNode;
}

export interface RegionCardProps {
  /** Préfixe de toutes les régions de la carte (`<id>.entete`, `<id>.contenu`, `<id>.actions`). Unique dans l'application. */
  id: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Contenu libre : rangé dans la région `<id>.contenu`. */
  children?: React.ReactNode;
  /** Boutons de la carte (ex. « Enregistrer ») : ils se réordonnent dans `<id>.actions` mais n'en sortent pas. */
  actions?: readonly RegionCardAction[];
  /** Réglages de départ du cadre (fusionnés par-dessus ceux de la carte). */
  settings?: RegionSettings;
}

/**
 * Une carte dont chaque conteneur est une région. La carte est un **bloc** : rien de ce qu'elle contient ne peut en
 * sortir, tout se réorganise librement dedans. Sa zone d'actions est un bloc à son tour (poupées russes) : « Enregistrer »
 * ne quitte jamais la zone d'actions, même si l'on vide ou réorganise le contenu.
 *
 * À rendre sous un `<RegionCardsProvider>` (une fois par racine React d'application).
 */
export const RegionCard: React.FC<RegionCardProps> = ({ id, title, description, children, actions, settings }) => {
  const frame: RegionSettings = {
    ...FRAME,
    ...settings,
    layout: { ...FRAME.layout, ...settings?.layout },
    appearance: { ...FRAME.appearance, ...settings?.appearance },
    rules: { ...settings?.rules, block: true },
  };
  return (
    <Region id={id} settings={frame}>
      {(title || description) && (
        <Region id={`${id}.entete`} settings={{ layout: { ...COLUMN, gap: '0.25rem' } }}>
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
        <Region id={`${id}.contenu`} settings={{ size: { grow: 1 } }}>
          <RegionItem id={`${id}.corps`} label="Contenu">
            {children}
          </RegionItem>
        </Region>
      )}
      {!!actions?.length && (
        <Region
          id={`${id}.actions`}
          settings={{
            layout: { mode: 'flex', direction: 'row', justify: 'flex-end', align: 'center', gap: '0.5rem' },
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
};

/**
 * Fournisseur des cartes d'une racine React (application, page). Il partage le système de régions du shell : les
 * réglages faits dans l'interface s'appliquent aux cartes. Aucune extension n'y est montée.
 */
export const RegionCardsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <RegionsProvider system={getRegionSystem()} elementSlot={null}>
    {children}
  </RegionsProvider>
);
