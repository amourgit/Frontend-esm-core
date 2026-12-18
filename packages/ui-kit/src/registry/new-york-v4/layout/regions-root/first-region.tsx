import React from 'react';
import { useTranslation } from 'react-i18next';
import { RegionItem, useRegions } from '@egen-civitas/esm-regions';
import { TOPBAR_NAMESPACE, TOPBAR_PREFIX, TOP_REGION } from './constants';

/** En édition, une barre sans région n'offre rien à cliquer : ce bouton crée la première, sous `page.haut`. */
export const FirstRegion: React.FC = () => {
  const { system, state, tree, viewport } = useRegions();
  const { t } = useTranslation(TOPBAR_NAMESPACE);
  const bar = tree.index.get(`region:${TOP_REGION}`);
  if (!state.draft || !bar || bar.children.some((child) => child.kind === 'region')) return null;
  return (
    <RegionItem id={`${TOP_REGION}.first-region`} region={TOP_REGION} label={t('regionAddFirst', '+ New region')}>
      <button
        type="button"
        data-region-editor-ui=""
        className="m-1 rounded-md border border-dashed border-(--border) px-3 py-1 text-sm"
        onClick={() =>
          system.execute({ type: 'create', id: `${TOPBAR_PREFIX}${Date.now().toString(36)}`, parent: TOP_REGION }, viewport)
        }
      >
        {t('regionAddFirst', '+ New region')}
      </button>
    </RegionItem>
  );
};
