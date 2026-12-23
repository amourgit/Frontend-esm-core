import { describe, expect, it } from 'vitest';
import { addMonths, compareDateOnly, isDateOnly, isDateOnlyWithin, rangesOverlap, todayDateOnly } from './dates';

describe('domain/dates', () => {
  it('valide le format AAAA-MM-JJ', () => {
    expect(isDateOnly('2025-03-01')).toBe(true);
    expect(isDateOnly('2025-3-1')).toBe(false);
    expect(isDateOnly('2025-02-30')).toBe(false);
  });

  it('compare les dates sans fuseau', () => {
    expect(compareDateOnly('2025-01-01', '2025-01-02')).toBeLessThan(0);
    expect(compareDateOnly('2025-01-02', '2025-01-01')).toBeGreaterThan(0);
    expect(compareDateOnly('2025-01-01', '2025-01-01')).toBe(0);
  });

  it('gère les intervalles semi-ouverts à droite', () => {
    expect(isDateOnlyWithin('2025-01-01', '2025-12-31', '2025-06-01')).toBe(true);
    expect(isDateOnlyWithin('2025-01-01', '2025-12-31', '2026-01-01')).toBe(false);
    expect(isDateOnlyWithin('2025-01-01', null, '2030-01-01')).toBe(true);
  });

  it('détecte les chevauchements', () => {
    expect(rangesOverlap('2025-01-01', '2025-01-31', '2025-01-31', null)).toBe(true);
    expect(rangesOverlap('2025-01-01', '2025-01-30', '2025-01-31', null)).toBe(false);
    expect(rangesOverlap('2025-01-01', null, '2024-01-01', '2024-12-31')).toBe(false);
  });

  it('ajoute des mois en UTC', () => {
    expect(addMonths('2025-01-31', 1)).toBe('2025-02-28');
    expect(addMonths('2025-01-15', 6)).toBe('2025-07-15');
  });

  it('renvoie la date du jour en UTC', () => {
    expect(todayDateOnly(new Date('2026-09-01T23:00:00Z'))).toBe('2026-09-01');
  });
});
