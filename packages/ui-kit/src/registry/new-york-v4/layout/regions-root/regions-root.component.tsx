/** @module @category Layout */
import React, { useEffect } from 'react';
import { Region, RegionsProvider, getRegionSystem } from '@egen-civitas/esm-regions';
import { useSession } from '@egen-civitas/esm-react-utils';

/** Racine de l'arbre global : toute disposition de page se pose sous cette région. */
export const FRAME_REGION = 'page';
export const ORGANIZATION = 'default';

/**
 * Le fournisseur permanent de régions du shell. Il vit à la racine de la page, jamais démonté : les compositions des
 * apps (`regions` de `routes.json`), les pages placées par région et les règles de route sont tous servis ici, quelle
 * que soit l'app active. Il ne connaît aucune disposition : celle-ci est proposée par une app (région `page`).
 */
export const RegionsRoot: React.FC = () => {
  const system = getRegionSystem();
  const user = useSession()?.user?.uuid ?? 'anonymous';

  useEffect(() => {
    void system.setContext({ organization: ORGANIZATION, user });
  }, [system, user]);

  return (
    <RegionsProvider system={system}>
      <Region id={FRAME_REGION} />
    </RegionsProvider>
  );
};
