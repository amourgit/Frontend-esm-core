import { describe, expect, it } from 'vitest';
import { bindingLabel, conflictsOf, holdKey, isBindingHeld } from './model';
import { resolveBinding, sanitizeBindings } from './registry';
import { TOPBAR_ACTION_LIST, TOPBAR_ACTIONS } from './topbar-actions';

const press = (held: Set<string>, code: string, flags: Partial<KeyboardEvent> = {}) =>
  holdKey(held, { code, key: code, ctrlKey: false, altKey: false, shiftKey: false, metaKey: false, ...flags });

describe('raccourcis', () => {
  it('le déplacement propose Ctrl gauche + Alt gauche, et rien d’autre ne l’arme', () => {
    const { defaultKeys } = TOPBAR_ACTIONS.drag;
    expect(defaultKeys).toEqual(['ControlLeft', 'AltLeft']);
    expect(isBindingHeld(new Set(['ControlLeft', 'AltLeft']), defaultKeys)).toBe(true);
    expect(isBindingHeld(new Set(['ControlLeft']), defaultKeys)).toBe(false);
    expect(isBindingHeld(new Set(['ControlRight', 'AltLeft']), defaultKeys)).toBe(false);
    expect(isBindingHeld(new Set(['ControlLeft', 'AltLeft', 'KeyE']), defaultKeys)).toBe(false);
  });

  it('AltGr ne compte pas comme Ctrl + Alt', () => {
    const held = press(press(new Set(), 'ControlLeft', { ctrlKey: true }), 'AltRight', { key: 'AltGraph' });
    expect([...held]).toEqual(['AltRight']);
  });

  it('oublie un modificateur dont le relâchement a été avalé par le système', () => {
    expect([...press(new Set(['ControlLeft', 'AltLeft']), 'KeyA')]).toEqual(['KeyA']);
  });

  it('priorité : utilisateur, puis configuration, puis proposition ; `[]` désactive', () => {
    const action = TOPBAR_ACTIONS.drag;
    expect(resolveBinding(action, {}, {})).toEqual(action.defaultKeys);
    expect(resolveBinding(action, {}, { [action.id]: ['ShiftRight'] })).toEqual(['ShiftRight']);
    expect(resolveBinding(action, { [action.id]: [] }, { [action.id]: ['ShiftRight'] })).toEqual([]);
    expect(sanitizeBindings({ a: ['KeyA'], b: 'x', c: ['<'] })).toEqual({ a: ['KeyA'] });
  });

  it('signale les conflits et se lit en clair', () => {
    const same = () => ['ControlLeft', 'KeyK'];
    expect(conflictsOf('topbar.undo', TOPBAR_ACTION_LIST, same).map((a) => a.id)).toContain('topbar.redo');
    expect(bindingLabel(TOPBAR_ACTIONS.drag.defaultKeys)).toBe('Ctrl gauche + Alt gauche');
  });
});
