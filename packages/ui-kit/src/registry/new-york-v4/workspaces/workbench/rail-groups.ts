import { getGlobalStore } from '@egen-civitas/esm-state';
import { useStore } from '@egen-civitas/esm-react-utils';
import { useMemo } from 'react';
import { isRailGroup, type RailGroup, type RailGroupKey, type RailSide, parseRailGroupKey } from './rail-layout';

/**
 * Groupes d'options d'un rail : une option se range dans un groupe (`meta.group`, ou `top` / `bottom` par défaut).
 * Un groupe existe dès qu'une option y est rangée ; `registerRailGroup` le nomme et règle où il se place (début ou fin
 * du rail) sans qu'il ait besoin d'options. Les groupes `top` (début) et `bottom` (fin) existent toujours.
 *
 * Ce n'est ni le placement mémorisé par l'utilisateur (`rail-layout.ts`) ni l'ouverture des zones (`zone-opening.ts`) :
 * ici on déclare seulement quels groupes existent et comment ils se présentent.
 */
export interface RailGroupDeclaration {
  rail: RailSide;
  id: RailGroup;
  /** Nom affiché (menus, étiquettes). Défaut : l'id. */
  label?: string;
  /** `start` : avant l'espace libre du rail (défaut) ; `end` : après, collé au bas du rail. */
  anchor?: 'start' | 'end';
  /** Rang parmi les groupes de même ancrage (croissant). */
  order?: number;
}

export interface RailGroupPresentation {
  label: string;
  anchor: 'start' | 'end';
  order: number;
}

type Declarations = Partial<Record<RailGroupKey, RailGroupDeclaration>>;

const SIDE_LABELS: Readonly<Record<RailSide, string>> = { left: 'Gauche', right: 'Droite' };

export const railGroupsStore = getGlobalStore<{ declared: Declarations }>('workbench-rail-groups', { declared: {} });

/** Déclare un groupe de rail ; retourne la fonction qui le retire. L'id doit être valide (lettres, chiffres, tirets). */
export function registerRailGroup(declaration: RailGroupDeclaration): () => void {
  if (!isRailGroup(declaration.id)) throw new Error(`Id de groupe de rail invalide : « ${declaration.id} »`);
  const key = `${declaration.rail}:${declaration.id}` as RailGroupKey;
  railGroupsStore.setState({ declared: { ...railGroupsStore.getState().declared, [key]: declaration } });
  return () => {
    const { [key]: _removed, ...rest } = railGroupsStore.getState().declared;
    railGroupsStore.setState({ declared: rest }, true);
  };
}

/** Présentation d'un groupe : celle déclarée, sinon celle de `top` / `bottom`, sinon un groupe libre au début. */
export function railGroupPresentation(key: RailGroupKey, declared: Declarations): RailGroupPresentation {
  const position = parseRailGroupKey(key);
  const id = position?.group ?? key;
  const own = declared[key];
  const isBottom = id === 'bottom';
  const isTop = id === 'top';
  return {
    label: own?.label ?? (isTop ? 'haut' : isBottom ? 'bas' : id),
    anchor: own?.anchor ?? (isBottom ? 'end' : 'start'),
    order: own?.order ?? (isTop ? -1 : isBottom ? 1000 : 0),
  };
}

/** Libellé complet pour les menus : « Gauche · Haut ». */
export function railGroupLabel(key: RailGroupKey, declared: Declarations = railGroupsStore.getState().declared): string {
  const side = parseRailGroupKey(key)?.rail ?? 'left';
  return `${SIDE_LABELS[side]} · ${railGroupPresentation(key, declared).label}`;
}

/** Groupes d'un côté, répartis avant/après l'espace libre du rail, chacun dans son rang puis par nom. */
export function arrangeRailGroups(
  keys: readonly RailGroupKey[],
  side: RailSide,
  declared: Declarations,
): { start: RailGroupKey[]; end: RailGroupKey[] } {
  const own = keys
    .filter((key) => parseRailGroupKey(key)?.rail === side)
    .map((key) => ({ key, ...railGroupPresentation(key, declared) }))
    .sort((a, b) => a.order - b.order || a.key.localeCompare(b.key));
  return {
    start: own.filter((group) => group.anchor === 'start').map((group) => group.key),
    end: own.filter((group) => group.anchor === 'end').map((group) => group.key),
  };
}

/** Clés des groupes déclarés (suit les enregistrements). */
export function useRailGroupKeys(): RailGroupKey[] {
  const { declared } = useStore(railGroupsStore);
  return useMemo(() => Object.keys(declared) as RailGroupKey[], [declared]);
}

export function useRailGroupDeclarations(): Declarations {
  return useStore(railGroupsStore).declared;
}
