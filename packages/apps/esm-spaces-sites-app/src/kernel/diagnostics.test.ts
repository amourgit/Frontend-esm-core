import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearIssues, getIssues, pushIssues, resetDiagnostics, setIssues, subscribeIssues } from './diagnostics';
import { makeIssue } from './issues';

describe('tampon de diagnostic', () => {
  let warn: ReturnType<typeof vi.spyOn>;
  let error: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    resetDiagnostics();
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    warn.mockRestore();
    error.mockRestore();
  });

  it('est vide au départ', () => {
    expect(getIssues()).toEqual([]);
  });

  it('range les problèmes par source et les expose tous', () => {
    setIssues('config', [makeIssue('INVALID_ID', 'space:X')]);
    setIssues('import', [makeIssue('MALFORMED_ITEM', 'site:#0')]);
    expect(getIssues().map((i) => i.code)).toEqual(['INVALID_ID', 'MALFORMED_ITEM']);
  });

  it('un recalcul REMPLACE les problèmes de sa source (le tampon ne grossit pas)', () => {
    setIssues('config', [makeIssue('INVALID_ID', 'space:X'), makeIssue('CYCLE', 'site:a')]);
    setIssues('config', [makeIssue('CYCLE', 'site:a')]);
    expect(getIssues().map((i) => i.code)).toEqual(['CYCLE']);
  });

  it('une liste vide retire la source', () => {
    setIssues('config', [makeIssue('CYCLE', 'site:a')]);
    expect(setIssues('config', [])).toBe(true);
    expect(getIssues()).toEqual([]);
  });

  it('ne notifie pas quand le contenu est identique', () => {
    const listener = vi.fn();
    setIssues('config', [makeIssue('CYCLE', 'site:a')]);
    subscribeIssues(listener);
    expect(setIssues('config', [makeIssue('CYCLE', 'site:a')])).toBe(false);
    expect(listener).not.toHaveBeenCalled();
  });

  it('notifie les abonnés (et le désabonnement fonctionne)', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeIssues(listener);
    setIssues('config', [makeIssue('CYCLE', 'site:a')]);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0][0]).toHaveLength(1);
    unsubscribe();
    setIssues('config', []);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('journalise en console UNE SEULE FOIS par couple (code, cible), même rejoué', () => {
    const issue = makeIssue('PARENT_NOT_FOUND', 'site:s', { site: 's', parent: 'p' });
    setIssues('config', [issue]);
    setIssues('config', []);
    setIssues('config', [issue]);
    expect(warn).toHaveBeenCalledTimes(1);
    setIssues('config', [issue, makeIssue('PARENT_NOT_FOUND', 'site:t')]);
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('utilise console.error pour une erreur et console.warn pour un avertissement', () => {
    setIssues('config', [makeIssue('UNSAFE_ROUTE', 'sites.route', {}, 'error'), makeIssue('CYCLE', 'site:a')]);
    expect(error).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('pushIssues ajoute des signalements ponctuels sans toucher aux autres sources', () => {
    setIssues('config', [makeIssue('CYCLE', 'site:a')]);
    pushIssues([makeIssue('MALFORMED_FIELD', 'sites')]);
    pushIssues([makeIssue('MALFORMED_FIELD', 'spaces')]);
    pushIssues([]);
    expect(getIssues().map((i) => i.target)).toEqual(['site:a', 'sites', 'spaces']);
  });

  it('clearIssues vide tout et prévient', () => {
    const listener = vi.fn();
    setIssues('config', [makeIssue('CYCLE', 'site:a')]);
    subscribeIssues(listener);
    clearIssues();
    expect(getIssues()).toEqual([]);
    expect(listener).toHaveBeenCalledTimes(1);
    clearIssues();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('un problème porte une clé de traduction et des paramètres, jamais une phrase figée', () => {
    expect(makeIssue('CYCLE', 'site:a', { site: 'a' })).toEqual({
      code: 'CYCLE',
      severity: 'warning',
      target: 'site:a',
      messageKey: 'ctx.issue.CYCLE',
      params: { site: 'a' },
    });
  });
});
