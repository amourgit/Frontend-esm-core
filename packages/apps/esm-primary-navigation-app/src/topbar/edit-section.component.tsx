import React from 'react';
import { useConfig } from '@egen-civitas/esm-framework';
import { type ConfigSchema } from '../config-schema';
import { useTopBarRegions, useTopBarRegionsState } from './regions';

/** Le SEUL interrupteur de l'édition, injecté dans les Paramètres. */
const TopBarEditSection: React.FC = () => {
  const system = useTopBarRegions(useConfig<ConfigSchema>().topbar);
  const { draft, context } = useTopBarRegionsState(system);
  if (!context.user) return null;

  return (
    <section className="flex items-center justify-between gap-3 p-3 text-sm">
      <span id="topbar-edit-label">Modifier la disposition de la barre</span>
      <button
        type="button"
        role="switch"
        aria-checked={!!draft}
        aria-labelledby="topbar-edit-label"
        className="rounded-full border border-(--border) px-3 py-1"
        onClick={() => (draft ? system.discard() : void system.edit('user'))}
      >
        {draft ? 'Activé' : 'Désactivé'}
      </button>
    </section>
  );
};

export default TopBarEditSection;
