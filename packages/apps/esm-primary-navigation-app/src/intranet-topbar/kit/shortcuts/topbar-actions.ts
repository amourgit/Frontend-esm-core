import type { ShortcutAction } from './model';

/** Actions exposées par la TopBar. Les identifiants sont un contrat : ne pas les renommer. */
export const TOPBAR_ACTIONS = {
  drag: {
    id: 'topbar.drag',
    title: 'Déplacer les éléments de la barre',
    description: 'Maintenir pour glisser un niveau, une région ou une option.',
    trigger: 'hold',
    defaultKeys: ['ControlLeft', 'AltLeft'],
  },
  toolbox: {
    id: 'topbar.toolbox',
    title: 'Ouvrir la boîte à outils de la barre',
    description: 'Équivalent clavier du clic droit.',
    trigger: 'press',
    defaultKeys: ['Alt', 'Shift', 'KeyT'],
  },
  editMode: {
    id: 'topbar.edit-mode',
    title: 'Activer ou quitter le mode édition',
    description: 'Contours, sélection multiple et redimensionnement.',
    trigger: 'press',
    defaultKeys: [],
  },
  undo: {
    id: 'topbar.undo',
    title: 'Annuler le dernier changement de la barre',
    description: 'Revient à la composition précédente.',
    trigger: 'press',
    defaultKeys: [],
  },
  redo: {
    id: 'topbar.redo',
    title: 'Rétablir le changement annulé',
    description: 'Rejoue le changement annulé.',
    trigger: 'press',
    defaultKeys: [],
  },
} as const satisfies Record<string, ShortcutAction>;

export const TOPBAR_ACTION_LIST: readonly ShortcutAction[] = Object.values(TOPBAR_ACTIONS);
