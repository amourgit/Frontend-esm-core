/** @category RegionLayout */
import React from 'react';
import { Region, RegionItem, RegionsProvider, getRegionSystem } from '@egen-civitas/esm-regions';
import { mergeSettings } from './merge-settings';
import type { RegionLayoutProps, RegionStructure } from './region-layout.types';
import styles from './region-layout.module.css';

/** Slot sur lequel une app (la même ou une autre) déclare les extensions destinées à la mise en page `id`. */
export const regionLayoutSlot = (id: string) => `${id.replace(/\./g, '-')}-layout-slot`;

/** Un bloc garde sa hauteur naturelle : c'est la colonne qui défile, pas lui qui s'écrase. */
const BLOCK = { size: { shrink: 0 } };

/**
 * Mise en page bâtie sur le moteur de régions du shell. Chaque zone est une région : ses réglages se surchargent par
 * le code (`settings`), par `meta.regions` dans `routes.json`, puis par l'éditeur de dispositions.
 *
 * Une zone reçoit son contenu de la page (`content`, `sections`) et des extensions déclarées sur
 * `regionLayoutSlot(id)` avec `meta.region.parent = "<id>.<segment>"`. Une zone sans rien n'occupe pas de place.
 */
export function RegionLayout<Zone extends string>({
  structure,
  id,
  content,
  sections,
  settings,
  scroll = 'page',
  backdrop,
  state,
}: RegionLayoutProps<Zone> & { structure: RegionStructure<Zone> }) {
  const zones = Object.keys(structure.zones) as Zone[];

  // Des fonctions et non des composants : `Region` ne reconnaît comme sous-dossiers que `Region` et `RegionItem`.
  const renderZone = (zone: Zone, order: number) => {
    const { segment, settings: defaults } = structure.zones[zone];
    const regionId = `${id}.${segment}`;
    const node = content?.[zone];
    return (
      <Region key={zone} id={regionId} settings={mergeSettings({ order, ...defaults(scroll) }, settings?.[zone])}>
        {node != null && node !== false ? (
          <RegionItem id={`${regionId}.contenu`} order={10} settings={BLOCK}>
            {node}
          </RegionItem>
        ) : null}
        {sections?.[zone]?.map((section, index) => (
          <RegionItem
            key={section.key}
            id={`${regionId}.${section.key}`}
            label={section.name}
            order={(index + 2) * 10}
            settings={BLOCK}
          >
            {section.content}
          </RegionItem>
        ))}
      </Region>
    );
  };

  const rendered = new Set<string>();
  const children = zones.map((zone, index) => {
    const { group } = structure.zones[zone];
    const order = (index + 1) * 10;
    if (!group) return renderZone(zone, order);
    if (rendered.has(group)) return null;
    rendered.add(group);
    const { segment, settings: defaults } = structure.groups![group];
    return (
      <Region
        key={group}
        id={`${id}.${segment}`}
        settings={mergeSettings({ order, ...defaults(scroll) }, settings?.[group])}
      >
        {zones.filter((z) => structure.zones[z].group === group).map((z) => renderZone(z, (zones.indexOf(z) + 1) * 10))}
      </Region>
    );
  });

  return (
    <RegionsProvider
      system={getRegionSystem()}
      elementSlot={regionLayoutSlot(id)}
      elementState={state}
      newRegionPrefix={`${id}.`}
    >
      <div className={styles.layout}>
        {backdrop ? (
          <div className={styles.backdrop} aria-hidden="true">
            {backdrop}
          </div>
        ) : null}
        <Region id={id} settings={mergeSettings(structure.root(scroll), settings?.root)}>
          {children}
        </Region>
      </div>
    </RegionsProvider>
  );
}
