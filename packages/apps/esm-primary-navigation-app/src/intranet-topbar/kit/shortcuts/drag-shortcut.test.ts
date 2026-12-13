import { describe, expect, it } from 'vitest';
import { holdKey, isShortcutHeld, shortcutLabel } from './drag-shortcut';

describe('raccourci de déplacement', () => {
  it('AltGr : le Ctrl gauche fictif de Windows est ignoré', () => {
    const ctrl = holdKey(new Set(), { code: 'ControlLeft', key: 'Control' });
    expect([...holdKey(ctrl, { code: 'AltRight', key: 'AltGraph' })]).toEqual(['AltRight']);
  });
  it('exige toutes les touches configurées, et l’Alt gauche n’est pas l’Alt droit', () => {
    expect(isShortcutHeld(new Set(['AltLeft']), ['AltRight'])).toBe(false);
    expect(isShortcutHeld(new Set(['ControlRight']), ['ControlRight', 'ShiftRight'])).toBe(false);
    expect(isShortcutHeld(new Set(['ShiftRight', 'ControlRight']), ['ControlRight', 'ShiftRight'])).toBe(true);
    expect(isShortcutHeld(new Set(['AltRight']), [])).toBe(false);
  });
  it('se lit en clair', () => {
    expect(shortcutLabel(['ControlRight', 'KeyM'])).toBe('Ctrl droit + M');
  });
});
