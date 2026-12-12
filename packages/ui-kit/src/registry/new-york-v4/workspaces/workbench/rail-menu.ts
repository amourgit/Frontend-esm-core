import type { ToolWindow } from './use-tool-windows';
import {
  isSameRailPosition,
  railGroupKey,
  RAIL_GROUP_KEYS,
  resetRailLayout,
  type RailGroupKey,
  type RailPosition,
} from './rail-layout';
import { moveToolWindow, restoreToolWindowPlacement, setToolWindowOpenMode } from './workbench.store';

/**
 * Menu contextuel d'une option de rail, composé de **sections** indépendantes : chacune est produite par un
 * fournisseur qui reçoit l'option visée et décide de ce qu'il propose (ou de rien). Ajouter un réglage = ajouter un
 * fournisseur (`registerRailMenuSection`), sans toucher au composant. Les actions passent par le store du
 * workbench : persistance et réouverture des zones y sont déjà gérées.
 */
export interface RailMenuItem {
  id: string;
  label: string;
  /** Précision courte, affichée en retrait à droite du libellé. */
  hint?: string;
  disabled?: boolean;
  /** Section `radio` : vrai pour le choix courant. */
  checked?: boolean;
  run: () => void;
}

export interface RailMenuSection {
  id: string;
  /** Intitulé de la section (nom accessible du groupe). */
  label?: string;
  /** `radio` : un seul choix courant (`checked`) ; `action` (défaut) : commandes. */
  kind?: 'action' | 'radio';
  items: RailMenuItem[];
}

export interface RailMenuContext {
  tool: ToolWindow;
  /** Répartition visible actuelle des rails (ids). */
  groups: Readonly<Record<RailGroupKey, readonly string[]>>;
}

export type RailMenuSectionProvider = (context: RailMenuContext) => RailMenuSection | null;

const MOVE_TARGETS: ReadonlyArray<{ position: RailPosition; label: string; hint: string }> = [
  { position: { rail: 'left', group: 'top' }, label: 'Gauche · haut', hint: 'zone gauche' },
  { position: { rail: 'left', group: 'bottom' }, label: 'Gauche · bas', hint: 'zone basse' },
  { position: { rail: 'right', group: 'top' }, label: 'Droite · haut', hint: 'zone droite' },
  { position: { rail: 'right', group: 'bottom' }, label: 'Droite · bas', hint: 'zone basse' },
];

/** Emplacement : où l'option apparaît (donc quelle zone elle ouvre). */
export const placementSection: RailMenuSectionProvider = ({ tool, groups }) => ({
  id: 'placement',
  label: 'Déplacer vers',
  items: MOVE_TARGETS.map(({ position, label, hint }) => ({
    id: `move:${railGroupKey(position)}`,
    label,
    hint,
    disabled: isSameRailPosition(position, tool.position),
    run: () => {
      const to = railGroupKey(position);
      const next = {} as Record<RailGroupKey, readonly string[]>;
      for (const key of RAIL_GROUP_KEYS) next[key] = groups[key].filter((id) => id !== tool.id);
      next[to] = [...next[to], tool.id];
      moveToolWindow(tool, position, next);
    },
  })),
});

/** Ouverture de la zone : compartiment par défaut ou compartiment séparé (zones latérales uniquement). */
export const openModeSection: RailMenuSectionProvider = ({ tool }) => {
  if (tool.zone === 'bottom') return null;
  const choice = (mode: 'default' | 'separate', label: string) => ({
    id: `mode:${mode}`,
    label,
    hint: tool.proposedMode === mode ? 'proposé' : undefined,
    checked: tool.openMode === mode,
    run: () => {
      if (tool.openMode !== mode) setToolWindowOpenMode(tool, mode);
    },
  });
  return {
    id: 'open-mode',
    label: 'Ouverture',
    kind: 'radio',
    items: [choice('default', 'Zone par défaut'), choice('separate', 'Compartiment séparé')],
  };
};

/** Retours aux valeurs proposées par les apps. */
export const resetSection: RailMenuSectionProvider = ({ tool }) => ({
  id: 'reset',
  items: [
    { id: 'restore', label: "Position d'origine", hint: "celle de l'app", run: () => restoreToolWindowPlacement(tool) },
    { id: 'reset-all', label: 'Tout réinitialiser', hint: 'tous les rails', run: () => resetRailLayout() },
  ],
});

const providers: RailMenuSectionProvider[] = [placementSection, openModeSection, resetSection];

/**
 * Ajoute une section au menu (avant la section de réinitialisation, qui reste en dernier). Retourne la fonction
 * qui la retire.
 */
export function registerRailMenuSection(provider: RailMenuSectionProvider): () => void {
  providers.splice(providers.length - 1, 0, provider);
  return () => {
    const index = providers.indexOf(provider);
    if (index !== -1) providers.splice(index, 1);
  };
}

/** Sections du menu pour l'option visée (celles sans élément sont omises). */
export function buildRailMenu(context: RailMenuContext): RailMenuSection[] {
  return providers
    .map((provider) => provider(context))
    .filter((section): section is RailMenuSection => section !== null && section.items.length > 0);
}
