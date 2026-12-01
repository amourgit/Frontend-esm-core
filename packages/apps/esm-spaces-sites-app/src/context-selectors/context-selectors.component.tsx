import React from 'react';
import { useConfig } from '@egen-civitas/esm-framework';
import { type ConfigSchema } from '../config-schema';
import { SpaceSelector } from '../spaces/space-selector.component';
import { useSpacesFromConfig } from '../spaces/use-spaces-config';
import { SiteCascade } from '../sites/site-cascade.component';
import { useSiteRegistry } from '../sites/site-registry';
import { useSiteFromUrl } from '../sites/site-route';
import { ContextGate } from '../kernel/context-gate';
import styles from './context-selectors.module.css';

/**
 * Sélecteurs d'Espace et de Site, injectés dans la TopBar comme UNE extension (voir routes.json) : la mise en page
 * (rangée sur grand écran, pile sur petit écran) est celle des deux champs ensemble. Chaque sélecteur peut être masqué
 * par la configuration (`selectors.showSpaces` / `selectors.showSites`).
 */
const ContextSelectorsContent: React.FC = () => {
  const { selectors } = useConfig<ConfigSchema>();
  useSpacesFromConfig();

  return (
    <div className={styles.selectors}>
      {selectors?.showSpaces !== false && <SpaceSelector />}
      {/* Niveau « sites » : tant que le mode n'est pas `full`, le registre n'est même pas lu. */}
      <ContextGate level="sites">
        <SiteSelectors showCascade={selectors?.showSites !== false} />
      </ContextGate>
    </div>
  );
};

/**
 * Le registre est publié (et l'URL suivie) même si la cascade est masquée : d'autres apps lisent les sites dans le
 * store. Composant à part pour que ces hooks ne s'exécutent que lorsque le niveau « sites » est actif.
 */
const SiteSelectors: React.FC<{ showCascade: boolean }> = ({ showCascade }) => {
  const { tree } = useSiteRegistry();
  useSiteFromUrl(tree);
  return showCascade ? <SiteCascade tree={tree} /> : null;
};

/** Point d'entrée de l'extension : éteint (`EGEN_CTX_MODE=off`), rien n'est monté, aucun hook ne s'exécute. */
const ContextSelectors: React.FC = () => (
  <ContextGate>
    <ContextSelectorsContent />
  </ContextGate>
);

export default ContextSelectors;
