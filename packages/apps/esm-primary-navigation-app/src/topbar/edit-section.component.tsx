import React from 'react';
import { setEditMode, useEditMode } from '@egen-civitas/esm-framework';

/** LE seul interrupteur du mode édition. Régions, rails et systèmes à venir lisent le même store. */
const EditSection: React.FC = () => {
  const active = useEditMode();

  return (
    <section className="flex items-center justify-between gap-3 p-3 text-sm">
      <span id="edit-mode-label">Mode édition de l’interface</span>
      <button
        type="button"
        role="switch"
        aria-checked={active}
        aria-labelledby="edit-mode-label"
        className="rounded-full border border-(--border) px-3 py-1"
        onClick={() => setEditMode(!active)}
      >
        {active ? 'Activé' : 'Désactivé'}
      </button>
    </section>
  );
};

export default EditSection;
