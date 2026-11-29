import { beforeEach, describe, expect, it } from 'vitest';
import {
  THEME_OVERRIDE_STORAGE_KEY,
  mergeThemeDocuments,
  readStoredThemeOverride,
  validateThemeOverride,
  writeStoredThemeOverride,
} from './theme-override';

const base = {
  meta: { name: 'base' },
  light: { background: '#fff', primary: '#00f' },
  dark: { background: '#000', primary: '#0ff' },
  tokens: { palette: { primary: { 500: '#00f' } }, radius: { sm: '4px' } },
};

describe('validateThemeOverride', () => {
  it('accepte un document complet', () => {
    const r = validateThemeOverride(JSON.stringify({ light: { primary: '#f00' }, dark: { primary: '#0f0' } }));
    expect(r.ok).toBe(true);
  });

  it('rejette un JSON mal formé', () => {
    expect(validateThemeOverride('{oops').ok).toBe(false);
  });

  it('rejette un non-objet et un document sans section', () => {
    expect(validateThemeOverride('[1,2]').ok).toBe(false);
    expect(validateThemeOverride('{"meta":{"name":"x"}}').ok).toBe(false);
  });

  it('rejette les valeurs non textuelles dans light/dark', () => {
    expect(validateThemeOverride('{"light":{"primary":{"nested":true}}}').ok).toBe(false);
  });

  it('convertit un item registry shadcn (cssVars + css) en document EGEN', () => {
    const registry = {
      $schema: 'https://ui.shadcn.com/schema/registry-item.json',
      name: 'Bubblegum',
      type: 'registry:style',
      cssVars: {
        theme: { radius: '0.4rem', 'font-sans': 'Poppins, sans-serif' },
        light: { background: 'oklch(0.9 0.02 345)', primary: 'oklch(0.6 0.18 348)' },
        dark: { background: 'oklch(0.25 0.03 234)', primary: 'oklch(0.9 0.08 87)' },
      },
      css: {
        '@layer base': {
          body: { 'letter-spacing': 'var(--tracking-normal)' },
          ':root': { '--palette-primary-500': 'oklch(0.5 0.1 200)', '--other': 'x' },
          '.dark': { '--dark-only': 'oklch(0.1 0 0)' },
        },
      },
    };
    const r = validateThemeOverride(JSON.stringify(registry));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.document.meta).toEqual({ name: 'Bubblegum' });
    expect(r.document.light).toMatchObject({
      radius: '0.4rem',
      'font-sans': 'Poppins, sans-serif',
      background: 'oklch(0.9 0.02 345)',
      primary: 'oklch(0.6 0.18 348)',
      'palette-primary-500': 'oklch(0.5 0.1 200)',
      other: 'x',
    });
    expect(r.document.dark).toMatchObject({
      background: 'oklch(0.25 0.03 234)',
      'dark-only': 'oklch(0.1 0 0)',
    });
    // les métadonnées registry et le style body sont ignorés
    expect(r.document).not.toHaveProperty('cssVars');
    expect(r.document).not.toHaveProperty('css');
    expect(r.document.light).not.toHaveProperty('letter-spacing');
  });

  it('rejette un item registry sans aucune variable', () => {
    expect(validateThemeOverride('{"cssVars":{"theme":{}},"name":"vide"}').ok).toBe(false);
  });
});

describe('mergeThemeDocuments', () => {
  it('fusionne en profondeur : la surcharge gagne, la base complète les manques', () => {
    const merged = mergeThemeDocuments(base, {
      light: { primary: '#f00' },
      tokens: { palette: { primary: { 600: '#f0f' } } },
    });
    expect(merged.light).toMatchObject({ background: '#fff', primary: '#f00' });
    expect(merged.dark).toMatchObject({ background: '#000', primary: '#0ff' });
    const tokens = merged.tokens as Record<string, Record<string, Record<string, string>>>;
    expect(tokens.palette.primary).toMatchObject({ 500: '#00f', 600: '#f0f' });
    expect(tokens.radius).toEqual({ sm: '4px' });
    expect(merged.meta).toEqual({ name: 'base' }); // meta jamais surchargé
  });
});

describe('surcharge persistée', () => {
  beforeEach(() => window.localStorage.clear());

  it('persiste et relit le JSON brut', () => {
    expect(readStoredThemeOverride()).toBeNull();
    writeStoredThemeOverride('{"light":{"primary":"#123456"}}');
    expect(readStoredThemeOverride()).toBe('{"light":{"primary":"#123456"}}');
  });

  it('lit une valeur corrompue sans planter (le runtime la traite comme absente)', () => {
    window.localStorage.setItem(THEME_OVERRIDE_STORAGE_KEY, '{cassé');
    expect(readStoredThemeOverride()).toBe('{cassé');
    expect(validateThemeOverride(readStoredThemeOverride()!).ok).toBe(false);
  });
});
