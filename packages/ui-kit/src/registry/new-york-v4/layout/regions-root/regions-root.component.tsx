/** @module @category Layout */
import React, { useCallback, useEffect } from 'react';
import type { AssignedExtension } from '@egen-civitas/esm-extensions';
import { Region, RegionItem, RegionsProvider, getRegionSystem, type RegionSettings } from '@egen-civitas/esm-regions';
import { useSession } from '@egen-civitas/esm-react-utils';
import { GlobalPageBackground } from '../page-background';
import { useActiveAppModules } from './active-modules';
import { BACKGROUND_REGION, FRAME_REGION, ORGANIZATION } from './constants';
import { FirstRegion } from './first-region';
import { useRegionsRootOptions } from './root-options';
import { ShellUiProvider, useShellUiState } from './shell-ui';
import { TransientLevels } from './transient/TransientLevels.component';

export { BACKGROUND_REGION, FRAME_REGION, ORGANIZATION };

const BACKGROUND_SETTINGS = { rules: { keep: true } };

/**
 * Le fournisseur permanent de régions du shell. Il vit à la racine de la page, jamais démonté : il est le SEUL à
 * rendre l'arbre. Les compositions des apps (`regions` de `routes.json`), les pages placées par région, les règles de
 * route, l'état d'interface des éléments (menus, recherche) et les annonces éphémères sont tous servis ici, quelle que
 * soit l'app active. Il ne connaît aucune disposition : celle-ci est proposée par une app (région `page`).
 *
 * Seule exception, volontaire : la région des fonds `page.fond`, enfant de `page` mais rendue en `fixed` sous
 * tout le reste. Chaque niveau est un élément, et le plus haut `order` qui affiche quelque chose recouvre les
 * autres : système (0) < app (10) < page déclarée dans routes.json (20) < `<PageBackground>` (30).
 */
export const RegionsRoot: React.FC = () => {
  const system = getRegionSystem();
  const user = useSession()?.user?.uuid ?? 'anonymous';
  const { sortChord, announcements } = useRegionsRootOptions();
  const ui = useShellUiState();
  const active = useActiveAppModules();

  useEffect(() => {
    void system.setContext({ organization: ORGANIZATION, user });
  }, [system, user]);

  // Hors édition : l'option d'une app inactive est masquée. L'app le propose (`meta.global`), l'UI a le dernier mot
  // (réglage `visibility.requiresActiveApp`).
  const isAvailable = useCallback(
    (extension: AssignedExtension, settings: RegionSettings) =>
      !(settings.visibility?.requiresActiveApp ?? (extension.meta as { global?: boolean })?.global !== true) ||
      active.has(extension.moduleName),
    [active],
  );

  return (
    <ShellUiProvider value={ui}>
      <RegionsProvider
        system={system}
        elementState={ui as unknown as Record<string, unknown>}
        isElementAvailable={isAvailable}
        sortChord={sortChord}
      >
        <RegionItem id="page.fond.app" region={BACKGROUND_REGION} order={10}>
          <GlobalPageBackground level="app" fallback="none" />
        </RegionItem>
        <RegionItem id="page.fond.page" region={BACKGROUND_REGION} order={30}>
          <GlobalPageBackground level="page" fallback="none" />
        </RegionItem>
        {/* Déclarée ici aussi : sans app d'ossature, les fonds écrits en code restent affichés. */}
        <Region id={FRAME_REGION}>
          <Region id={BACKGROUND_REGION} settings={BACKGROUND_SETTINGS} />
        </Region>
        <FirstRegion />
        <TransientLevels dateRules={announcements} />
      </RegionsProvider>
    </ShellUiProvider>
  );
};
