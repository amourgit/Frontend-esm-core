import { describe, expect, it } from 'vitest';
import { ThemeStylesRuntime, defaultThemeStyles } from '@egen-civitas/esm-theme';
import { flattenTokens, themeDocument } from './local-theme';

const overrideId = themeDocument.meta?.name ?? 'local-theme';

describe('local theme override', () => {
  it('émet les variables sur :root et .dark sans erreur de validation', () => {
    const runtime = new ThemeStylesRuntime();
    runtime.apply(defaultThemeStyles, 'light');

    const rootTokens = flattenTokens(themeDocument.tokens);
    // Ne doit pas lever : toutes les valeurs passent la grammaire de sécurité.
    runtime.setOverride(overrideId, {
      light: { ...themeDocument.light, ...rootTokens },
      dark: themeDocument.dark,
    });

    const el = document.head.querySelector(`style[data-egen-override="${overrideId}"]`);
    expect(el).not.toBeNull();
    const css = el!.textContent ?? '';
    // Les valeurs attendues suivent le document déposé (local-theme.json) :
    // le test vérifie l'émission, pas un thème particulier.
    expect(css).toContain(`--background: ${themeDocument.light.background}`);
    expect(css).toContain(`--primary: ${themeDocument.light.primary}`);
    expect(css).toContain(`--palette-primary-600: ${themeDocument.tokens.palette.primary['600']}`);
    expect(css).toContain(`--z-index-modal: ${themeDocument.tokens.zIndex.modal}`);
    // dark section
    expect(css).toContain('.dark');
  });
});
