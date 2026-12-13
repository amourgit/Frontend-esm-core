import React, { useEffect, useState } from 'react';
import { type Binding, bindingLabel, conflictsOf, holdKey, type ShortcutAction } from './model';
import { setUserBinding } from './registry';
import styles from '../composition/composition.module.css';

/** Réglage des raccourcis : maintenir les touches voulues puis en relâcher une. Échap annule l'enregistrement. */
export const ShortcutSettings: React.FC<{
  actions: readonly ShortcutAction[];
  resolve: (action: ShortcutAction) => Binding;
}> = ({ actions, resolve }) => {
  const [recording, setRecording] = useState<string | null>(null);

  useEffect(() => {
    if (!recording) return;
    let keys = new Set<string>();
    const stop = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    const onDown = (event: KeyboardEvent) => {
      stop(event);
      if (event.code === 'Escape') return setRecording(null);
      keys = holdKey(keys, event);
    };
    const onUp = (event: KeyboardEvent) => {
      stop(event);
      if (!keys.size) return;
      setUserBinding(recording, [...keys]);
      setRecording(null);
    };
    // En capture sur `window` : ni la boîte ni les actions ne doivent réagir pendant l'enregistrement.
    window.addEventListener('keydown', onDown, true);
    window.addEventListener('keyup', onUp, true);
    return () => {
      window.removeEventListener('keydown', onDown, true);
      window.removeEventListener('keyup', onUp, true);
    };
  }, [recording]);

  return (
    <details>
      <summary>Raccourcis clavier</summary>
      {actions.map((action) => {
        const conflicts = conflictsOf(action.id, actions, resolve);
        return (
          <div key={action.id} role="group" aria-label={action.title} title={action.description}>
            <p>
              {action.title} : <strong>{bindingLabel(resolve(action))}</strong>
              {action.trigger === 'hold' && ' (à maintenir)'}
            </p>
            {conflicts.length > 0 && (
              <p className={styles.error}>Mêmes touches que : {conflicts.map((c) => c.title).join(', ')}</p>
            )}
            <div className={styles.row}>
              <button
                type="button"
                aria-pressed={recording === action.id}
                onClick={() => setRecording((r) => (r === action.id ? null : action.id))}
              >
                {recording === action.id ? 'Appuyez sur les touches…' : 'Modifier'}
              </button>
              <button type="button" onClick={() => setUserBinding(action.id, [])}>
                Désactiver
              </button>
              <button type="button" onClick={() => setUserBinding(action.id, null)}>
                Par défaut
              </button>
            </div>
          </div>
        );
      })}
    </details>
  );
};
