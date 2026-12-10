import { describe, expect, it } from 'vitest';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { assertSafeBridgeKeys, FORBIDDEN_BRIDGE_KEY, ALLOWED_BRIDGE_KEYS } = require('./env-bridge');

describe('assertSafeBridgeKeys (G1)', () => {
  it.each([
    'EGEN_APP_SECRET',
    'EGEN_DEV_TOKEN',
    'EGEN_DEV_API_KEY',
    'EGEN_DEV_APIKEY',
    'EGEN_APP_PASSWORD',
    'EGEN_APP_PASSWD',
    'EGEN_PRIVATE_KEY',
    'EGEN_DB_CREDENTIALS',
    'egenAppToken',
    'egenAppSecret',
  ])('refuse %s', (key) => {
    expect(() => assertSafeBridgeKeys('TEST', [key])).toThrow(/évoque un secret/);
  });

  it('liste tous les noms fautifs et nomme le pont', () => {
    expect(() => assertSafeBridgeKeys('EGEN_APP_*', ['EGEN_APP_MODE', 'EGEN_APP_TOKEN', 'EGEN_APP_PASSWORD'])).toThrow(
      /Pont EGEN_APP_\* : EGEN_APP_TOKEN, EGEN_APP_PASSWORD/,
    );
  });

  it.each([
    'EGEN_APP_JWKS', // ensemble de clés PUBLIQUES
    'EGEN_APP_JWKS_URL',
    'EGEN_APP_REQUIRED_PRIVILEGES', // « privilege » n'est pas « private »
    'EGEN_APP_JWT_CLAIM',
    'egenTarget',
    'egenAppMode',
  ])('accepte %s', (key) => {
    expect(() => assertSafeBridgeKeys('TEST', [key])).not.toThrow();
  });

  it("la liste d'exceptions est vide : toute exception doit être ajoutée, commentée et relue", () => {
    expect(ALLOWED_BRIDGE_KEYS.size).toBe(0);
  });

  it('une exception explicite est respectée', () => {
    ALLOWED_BRIDGE_KEYS.add('EGEN_APP_PUBLIC_TOKEN_KEY');
    try {
      expect(() => assertSafeBridgeKeys('TEST', ['EGEN_APP_PUBLIC_TOKEN_KEY'])).not.toThrow();
    } finally {
      ALLOWED_BRIDGE_KEYS.delete('EGEN_APP_PUBLIC_TOKEN_KEY');
    }
  });
});

describe('ponts réels de rspack.config.js', () => {
  it('le motif interdit reste insensible à la casse', () => {
    expect(FORBIDDEN_BRIDGE_KEY.flags).toContain('i');
  });
});
