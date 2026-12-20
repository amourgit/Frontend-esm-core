/** @module @category Layout */
import React, { useCallback, useEffect } from 'react';
import type { AssignedExtension } from '@egen-civitas/esm-extensions';
import { Region, RegionsProvider, getRegionSystem, type RegionSettings } from '@egen-civitas/esm-regions';
import { useSession } from '@egen-civitas/esm-react-utils';
import { regionContributors } from '../../lib/region-contributors';
import { useActiveAppModules } from './active-modules';
import { FRAME_REGION, ORGANIZATION } from './constants';
import { FirstRegion } from './first-region';
import { useRegionsRootOptions } from './root-options';
import { ShellUiProvider, useShellUiState } from './shell-ui';
import { TransientLevels } from './transient/TransientLevels.component';

export { FRAME_REGION, ORGANIZATION };

/**
 * Le fournisseur permanent de régions du shell. Il vit à la racine de la page, jamais démonté : il est le SEUL à
 * rendre l'arbre. Les compositions des apps (`regions` de `routes.json`), les pages placées par région, les règles de
 * route, l'état d'interface des éléments (menus, recherche) et les annonces éphémères sont tous servis ici, quelle que
 * soit l'app active. Il ne connaît aucune disposition : celle-ci est proposée par une app (région `page`).
 *
 * Les fonds n'y ont rien de particulier : `page.fond` est une région comme les autres, déclarée par l'app d'ossature
 * (`esm-layout-app`) avec ses niveaux (système, app, page) : voir docs/SUIVI-SHELL-REGIONS.md.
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
        <Region id={FRAME_REGION} />
        <FirstRegion />
        <TransientLevels dateRules={announcements} />
        {/* Contributions enregistrées par les couches hautes (rails du workbench…) : `layout` ne peut
            pas les importer, voir `lib/region-contributors`. */}
        {regionContributors().map((Contributor, index) => (
          <Contributor key={Contributor.displayName ?? Contributor.name ?? index} />
        ))}
      </RegionsProvider>
    </ShellUiProvider>
  );
};
