import { isLevelId } from './regions';

// =============================================================================
//  Ce qu'une app DÉCLARE dans `meta.topbar` (pur). Une app n'impose AUCUN emplacement : elle propose un niveau,
//  l'option arrive dans sa région par défaut, puis la configuration et l'utilisateur l'organisent.
//
//    level       niveau proposé (obligatoire) ; créé s'il n'existe pas.
//    rank        position proposée du niveau dans la pile (plus petit = plus haut).
//    order       ordre proposé dans la région par défaut.
//    persistent  `true` : reste visible quand la recherche occupe la rangée en mobile.
//    background  `true` : décor rendu dans le calque d'arrière-plan du niveau.
// =============================================================================

export interface TopBarPlacement {
  level: string;
  rank?: number;
  order: number;
  persistent?: boolean;
  background?: boolean;
}

export type PlacementWarn = (message: string) => void;

/** Une déclaration invalide n'affiche rien et ne casse jamais la TopBar. */
export function readPlacement(
  raw: unknown,
  fallbackOrder = 0,
  owner = 'extension inconnue',
  warn: PlacementWarn = (m) => console.warn(m),
): TopBarPlacement | null {
  if (!raw || typeof raw !== 'object') {
    warn(`[topbar] « ${owner} » : \`meta.topbar\` manquant (attendu : { level, rank?, order? }).`);
    return null;
  }
  const p = raw as Record<string, unknown>;
  if (!isLevelId(p.level)) {
    warn(`[topbar] « ${owner} » : niveau invalide « ${String(p.level)} » (minuscules, chiffres et tirets).`);
    return null;
  }
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
  return {
    level: p.level,
    rank: num(p.rank),
    order: num(p.order) ?? fallbackOrder,
    persistent: p.persistent === true ? true : undefined,
    background: p.background === true || p.region === 'background' ? true : undefined,
  };
}
