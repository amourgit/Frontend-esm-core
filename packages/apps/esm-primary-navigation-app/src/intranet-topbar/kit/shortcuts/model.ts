// =============================================================================
//  Raccourcis clavier — modèle PUR (aucune dépendance : destiné à migrer tel quel dans le moteur du framework).
//
//  Une APP DÉCLARE des actions avec un raccourci proposé ; la configuration puis l'utilisateur peuvent le
//  surcharger ; un moteur exécute l'action en tenant compte de la surcharge.
// =============================================================================

/** Codes physiques (`KeyboardEvent.code`) à enfoncer ensemble. `Control`, `Alt`, `Shift`, `Meta` = l'un ou l'autre côté. */
export type Binding = readonly string[];

export interface ShortcutAction {
  /** Identifiant stable et unique, préfixé par son domaine (`topbar.drag`). Sert de clé aux surcharges. */
  id: string;
  title: string;
  description: string;
  /** `hold` : active tant que les touches sont maintenues. `press` : déclenchée une fois à la frappe. */
  trigger: 'hold' | 'press';
  /** Proposition de l'app ; vide = aucune tant que l'utilisateur n'en choisit pas. */
  defaultKeys: Binding;
}

const GENERIC = new Set(['Control', 'Alt', 'Shift', 'Meta']);

export const isBinding = (value: unknown): value is string[] =>
  Array.isArray(value) &&
  value.length <= 4 &&
  value.every((k) => typeof k === 'string' && /^[A-Za-z0-9]{1,24}$/.test(k));

const matches = (token: string, code: string) => token === code || (GENERIC.has(token) && code.startsWith(token));

/** Exactement ces touches : toutes présentes, et aucune étrangère. */
export const isBindingHeld = (held: ReadonlySet<string>, binding: Binding) =>
  binding.length > 0 &&
  binding.every((token) => [...held].some((code) => matches(token, code))) &&
  [...held].every((code) => binding.some((token) => matches(token, code)));

/**
 * Ensemble des touches enfoncées après un `keydown`. Deux corrections :
 *  - AltGr s'accompagne sous Windows d'un Ctrl gauche fictif ;
 *  - un `keyup` avalé par le système est rattrapé grâce aux indicateurs de modificateurs de l'évènement.
 */
export function holdKey(
  held: ReadonlySet<string>,
  event: Pick<KeyboardEvent, 'code' | 'key' | 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey'>,
): Set<string> {
  const altGraph = event.key === 'AltGraph' || held.has('AltRight');
  const stale = (code: string) =>
    (code.startsWith('Control') && !event.ctrlKey) ||
    (code.startsWith('Alt') && !event.altKey && !altGraph) ||
    (code.startsWith('Shift') && !event.shiftKey) ||
    (code.startsWith('Meta') && !event.metaKey);
  const next = new Set([...held].filter((code) => !stale(code)));
  next.add(event.code);
  if (event.code === 'AltRight' && event.key === 'AltGraph') next.delete('ControlLeft');
  return next;
}

const NAMES: Record<string, string> = {
  Control: 'Ctrl',
  ControlLeft: 'Ctrl gauche',
  ControlRight: 'Ctrl droit',
  Alt: 'Alt',
  AltLeft: 'Alt gauche',
  AltRight: 'Alt droit (AltGr)',
  Shift: 'Maj',
  ShiftLeft: 'Maj gauche',
  ShiftRight: 'Maj droite',
  Meta: 'Méta',
  MetaLeft: 'Méta gauche',
  MetaRight: 'Méta droite',
  Space: 'Espace',
};
export const bindingLabel = (binding: Binding) =>
  binding.length ? binding.map((k) => NAMES[k] ?? k.replace(/^(Key|Digit)/, '')).join(' + ') : 'aucun';

/** Actions de même déclenchement qui répondent aux mêmes touches. */
export function conflictsOf(id: string, actions: readonly ShortcutAction[], resolve: (a: ShortcutAction) => Binding) {
  const mine = actions.find((a) => a.id === id);
  if (!mine) return [];
  const signature = (a: ShortcutAction) => [...resolve(a)].sort().join('+');
  const own = signature(mine);
  return own ? actions.filter((a) => a.id !== id && signature(a) === own) : [];
}
