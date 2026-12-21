import React, { type ComponentProps } from 'react';
import { RegionItem, type RegionsNode } from '@egen-civitas/esm-regions';
import { egenComponentDecorator } from '@egen-civitas/esm-react-utils';
import type { ToolWindowAnchor } from '@egen-civitas/esm-extensions';
import { registerRegionContributor } from '../../lib/region-contributors';
import { ToolWindowZone } from './tool-window-zone.component';
import { ZONE_REGION_IDS, ZONE_LABELS } from './zone-opening';

/**
 * Les zones dans l'arbre de régions : chaque zone est un **élément** de sa région (`page.zone-gauche`, `page.zone-droite`,
 * `page.zone-bas`) et ses compartiments sont des éléments de la région `groupe.compartiments` qu'elle contient. Plus
 * d'hôte ni de racine React propre : le moteur de régions place, masque (règles, dimensions) et configure les zones comme
 * le reste de l'ossature ; la zone ouverte par une option reste décidée par `zone-opening.ts`.
 *
 * Les zones sont des éléments de châssis du shell : décorées comme une app (contexte de composant, i18n, garde d'erreur),
 * sans mode strict, montées une seule fois.
 */
const DecoratedToolWindowZone = egenComponentDecorator<ComponentProps<typeof ToolWindowZone>>({
  moduleName: '@egen-civitas/esm-styleguide',
  featureName: 'workbench',
  strictMode: false,
})(ToolWindowZone);

/** Pas de boîte pour l'enveloppe : le cadre de la zone reste l'enfant direct de sa région. */
const FRAME: RegionsNode = { appearance: { css: { display: 'contents' } } };

const ANCHORS: readonly ToolWindowAnchor[] = ['left', 'right', 'bottom'];

/** À poser une fois dans le fournisseur de régions. */
export function ZoneElements() {
  return (
    <>
      {ANCHORS.map((anchor) => (
        <RegionItem
          key={anchor}
          id={`zone.${anchor}.frame`}
          region={ZONE_REGION_IDS[anchor]}
          order={10}
          label={ZONE_LABELS[anchor]}
          settings={FRAME}
        >
          <DecoratedToolWindowZone anchor={anchor} />
        </RegionItem>
      ))}
    </>
  );
}

registerRegionContributor(ZoneElements);
