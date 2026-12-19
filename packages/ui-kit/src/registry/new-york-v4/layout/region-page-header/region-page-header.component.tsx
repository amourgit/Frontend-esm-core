/** @module @category Layout */
import React from 'react';
import { Region, RegionItem, type RegionSettings } from '@egen-civitas/esm-regions';
import type { RegionCardAction } from '../region-card';

export interface RegionPageHeaderProps {
  /** Préfixe des régions de l'en-tête (`<id>.identite`, `<id>.actions`). Unique dans l'application. */
  id: string;
  title: React.ReactNode;
  /** Pictogramme à gauche du titre. */
  illustration?: React.ReactNode;
  /** Boutons à droite : ils se réordonnent dans `<id>.actions` mais n'en sortent pas. */
  actions?: readonly RegionCardAction[];
  settings?: RegionSettings;
}

const ROW = { mode: 'flex', direction: 'row', align: 'center' } as const;

/**
 * L'en-tête de page en régions en bloc : l'identité (pictogramme + titre) et les actions sont deux blocs dans un bloc. Les
 * actions ne passent jamais du côté de l'identité, et inversement ; chaque côté se réordonne ou se masque librement.
 * À rendre sous un `<RegionCardsProvider>` (ou seul : l'en-tête n'a alors pas de fournisseur de régions).
 */
export const RegionPageHeader: React.FC<RegionPageHeaderProps> = ({ id, title, illustration, actions, settings }) => (
  <Region
    id={id}
    settings={{
      layout: { ...ROW, justify: 'space-between', gap: '1rem' },
      appearance: { padding: '1rem 0' },
      ...settings,
      rules: { ...settings?.rules, block: true },
    }}
  >
    <Region id={`${id}.identite`} settings={{ layout: { ...ROW, gap: '1rem' }, rules: { block: true } }}>
      {illustration && (
        <RegionItem id={`${id}.illustration`} label="Pictogramme">
          {illustration}
        </RegionItem>
      )}
      <RegionItem id={`${id}.titre`} label="Titre">
        <h1 className="text-2xl leading-none font-semibold">{title}</h1>
      </RegionItem>
    </Region>
    {!!actions?.length && (
      <Region id={`${id}.actions`} settings={{ layout: { ...ROW, gap: '0.5rem' }, rules: { block: true } }}>
        {actions.map((action) => (
          <RegionItem key={action.id} id={action.id} label={action.id}>
            {action.content}
          </RegionItem>
        ))}
      </Region>
    )}
  </Region>
);
