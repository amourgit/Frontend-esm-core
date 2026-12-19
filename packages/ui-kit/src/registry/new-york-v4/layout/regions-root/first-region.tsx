import React from 'react';
import { useTranslation } from 'react-i18next';
import { RegionItem, useRegions } from '@egen-civitas/esm-regions';
import { TOPBAR_NAMESPACE, TOPBAR_PREFIX, TOPBAR_PRINCIPAL } from './constants';

/** En édition, une barre sans niveau n'offre rien à cliquer : ce bouton crée le premier, dans `topbar.principal`. */
export const FirstRegion: React.FC = () => {
  const { system, state, tree, viewport } = useRegions();
  const { t } = useTranslation(TOPBAR_NAMESPACE);
  const bar = tree.index.get(`region:${TOPBAR_PRINCIPAL}`);
  if (!state.draft || !bar || bar.children.some((child) => child.kind === 'region')) return null;
  return (
    <RegionItem
      id={`${TOPBAR_PRINCIPAL}.first-region`}
      region={TOPBAR_PRINCIPAL}
      label={t('regionAddFirst', '+ New region')}
    >
      <button
        type="button"
        data-region-editor-ui=""
        className="m-1 rounded-md border border-dashed border-(--border) px-3 py-1 text-sm"
        onClick={() =>
          system.execute(
            { type: 'create', id: `${TOPBAR_PREFIX}${Date.now().toString(36)}`, parent: TOPBAR_PRINCIPAL },
            viewport,
          )
        }
      >
        {t('regionAddFirst', '+ New region')}
      </button>
    </RegionItem>
  );
};
