/** @category RegionLayout */
import React from 'react';
import { Region, RegionItem, RegionsProvider, getRegionSystem } from '@egen-civitas/esm-regions';
import { mergeSettings } from './merge-settings';
import type { RegionLayoutProps, RegionStructure } from './region-layout.types';
import styles from './region-layout.module.css';

/** Slot sur lequel une app (la même ou une autre) déclare les extensions destinées à la mise en page `id`. */
export const regionLayoutSlot = (id: string) => `${id.replace(/\./g, '-')}-layout-slot`;

/**
 * Mise en page bâtie sur le moteur de régions du shell. Chaque zone est une région : ses réglages se surchargent par
 * le code (`settings`), par `meta.regions` dans `routes.json`, puis par l'éditeur de dispositions.
 *
 * Une zone reçoit son contenu de la page (`content`) et des extensions déclarées sur `regionLayoutSlot(id)` avec
 * `meta.region.parent = "<id>.<segment>"`. Une zone sans rien n'occupe pas de place.
 */
export function RegionLayout<Zone extends string>({
  structure,
  id,
  content,
  settings,
  scroll = 'page',
  state,
}: RegionLayoutProps<Zone> & { structure: RegionStructure<Zone> }) {
  const zones = Object.keys(structure.zones) as Zone[];
  return (
    <RegionsProvider
      system={getRegionSystem()}
      elementSlot={regionLayoutSlot(id)}
      elementState={state}
      newRegionPrefix={`${id}.`}
    >
      <div className={styles.layout}>
        <Region id={id} settings={mergeSettings(structure.root(scroll), settings?.root)}>
          {zones.map((zone, index) => {
            const { segment, settings: defaults } = structure.zones[zone];
            const regionId = `${id}.${segment}`;
            const node = content?.[zone];
            return (
              <Region
                key={zone}
                id={regionId}
                settings={mergeSettings({ order: (index + 1) * 10, ...defaults(scroll) }, settings?.[zone])}
              >
                {node != null && node !== false ? (
                  <RegionItem id={`${regionId}.contenu`} order={10}>
                    {node}
                  </RegionItem>
                ) : null}
              </Region>
            );
          })}
        </Region>
      </div>
    </RegionsProvider>
  );
}
