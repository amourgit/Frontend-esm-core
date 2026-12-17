import { describe, expect, it } from 'vitest';
import allowedLocales from '../../../../../tools/allowed-locales.json';
import { getLocaleFlag } from './locale-flags';

describe('drapeaux des langues', () => {
  it('chaque langue proposée dans le modal a son drapeau', () => {
    expect(allowedLocales.filter((locale) => !getLocaleFlag(locale))).toEqual([]);
  });

  it('une locale inconnue n’affiche rien', () => {
    expect(getLocaleFlag('xx')).toBe('');
  });
});
