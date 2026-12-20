import type { ToolWindow } from './use-tool-windows';
import { arrangeRailGroups, railGroupLabel, railGroupsStore } from './rail-groups';
import {
  isSameRailPosition,
  parseRailGroupKey,
  railGroupKey,
  zoneForPosition,
  RAIL_GROUP_KEYS,
  resetRailLayout,
  type RailGroupKey,
  type RailPosition,
} from './rail-layout';
import {
  moveToolWindow,
  restoreToolWindowPlacement,
  setGroupOpeningZone,
  setToolWindowOpenMode,
  setToolWindowOpeningZone,
} from './workbench.store';
import { resetZoneOpening, ZONE_LABELS, ZONE_TARGETS, zoneOpeningStore, type ZoneTarget } from './zone-opening';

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

/** Groupes où l'option peut aller : les quatre par défaut et tous ceux qui existent (déclarés ou nommés par une app). */
function moveTargets(groups: Readonly<Record<RailGroupKey, readonly string[]>>) {
  const declared = railGroupsStore.getState().declared;
  const keys = new Set<RailGroupKey>([...RAIL_GROUP_KEYS, ...(Object.keys(groups) as RailGroupKey[])]);
  return (['left', 'right'] as const).flatMap((side) => {
    const { start, end } = arrangeRailGroups([...keys], side, declared);
    return [...start, ...end].map((key) => {
      const position = parseRailGroupKey(key)!;
      return { position, label: railGroupLabel(key, declared), hint: ZONE_LABELS[zoneForPosition(position)].toLowerCase() };
    });
  });
}

/** Emplacement : où l'option apparaît (dans quel groupe de quel rail). */
export const placementSection: RailMenuSectionProvider = ({ tool, groups }) => ({
  id: 'placement',
  label: 'Déplacer vers',
  items: moveTargets(groups).map(({ position, label, hint }) => ({
    id: `move:${railGroupKey(position)}`,
    label,
    hint,
    disabled: isSameRailPosition(position, tool.position),
    run: () => {
      const to = railGroupKey(position);
      const next = {} as Record<RailGroupKey, readonly string[]>;
      for (const key of Object.keys(groups) as RailGroupKey[]) next[key] = groups[key].filter((id) => id !== tool.id);
      next[to] = [...(next[to] ?? []), tool.id];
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

/** Choix radio « automatique + une entrée par zone », partagé par l'option et le groupe. */
function zoneChoices(current: ZoneTarget | null, autoHint: string | undefined, choose: (zone: ZoneTarget | null) => void) {
  return [
    { id: 'zone:auto', label: 'Automatique', hint: autoHint, checked: current === null, run: () => choose(null) },
    ...ZONE_TARGETS.map((zone) => ({
      id: `zone:${zone}`,
      label: ZONE_LABELS[zone],
      checked: current === zone,
      run: () => choose(zone),
    })),
  ];
}

/**
 * Zone ouverte par l'option : libre et indépendante du rail qui la porte (une option du rail gauche peut ouvrir la
 * zone droite). « Automatique » suit le groupe, puis la configuration de l'app, puis la position.
 */
export const openingZoneSection: RailMenuSectionProvider = ({ tool }) => ({
  id: 'opening-zone',
  label: "S'ouvre dans",
  kind: 'radio',
  items: zoneChoices(tool.zoneOverride, tool.zoneOverride === null ? ZONE_LABELS[tool.zone] : undefined, (zone) =>
    setToolWindowOpeningZone(tool, zone),
  ),
});

/** Menu d'un groupe d'options : la zone s'applique à toutes celles du groupe qui n'ont pas de choix propre. */
export interface RailGroupMenuContext {
  key: RailGroupKey;
  tools: readonly ToolWindow[];
}

export function buildRailGroupMenu({ key, tools }: RailGroupMenuContext): RailMenuSection[] {
  const current = zoneOpeningStore.getState().groups[key] ?? null;
  return [
    {
      id: 'group-opening-zone',
      label: 'Le groupe ouvre dans',
      kind: 'radio',
      items: zoneChoices(current, undefined, (zone) => setGroupOpeningZone(key, zone, tools)),
    },
  ];
}

/** Retours aux valeurs proposées par les apps. */
export const resetSection: RailMenuSectionProvider = ({ tool }) => ({
  id: 'reset',
  items: [
    { id: 'restore', label: "Position d'origine", hint: "celle de l'app", run: () => restoreToolWindowPlacement(tool) },
    { id: 'reset-all', label: 'Tout réinitialiser', hint: 'tous les rails', run: () => {
          resetRailLayout();
          resetZoneOpening();
        },
      },
  ],
});

const providers: RailMenuSectionProvider[] = [placementSection, openingZoneSection, openModeSection, resetSection];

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
