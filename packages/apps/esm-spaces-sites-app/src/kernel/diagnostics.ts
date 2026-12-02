import { type Issue } from './issues';

// =============================================================================
//  TAMPON DE DIAGNOSTIC
//
//  Le noyau ne plante jamais sur une configuration absurde : il dégrade et rapporte des `Issue`. Ce tampon les garde en
//  mémoire pour l'onglet « Diagnostic » de l'administration, et les signale en console UNE SEULE FOIS par couple
//  (code, cible) : la validation est rejouée à chaque recalcul, la console ne doit pas être inondée.
//
//  Les problèmes sont rangés PAR SOURCE : un recalcul remplace ceux de sa source (le tampon ne grossit pas indéfiniment).
// =============================================================================

type Listener = (issues: Issue[]) => void;

const bySource = new Map<string, Issue[]>();
const logged = new Set<string>();
const listeners = new Set<Listener>();

function logOnce(issue: Issue): void {
  const key = `${issue.code}|${issue.target}`;
  if (logged.has(key)) return;
  logged.add(key);
  const log = issue.severity === 'error' ? console.error : console.warn;
  log(`[ctx] ${issue.code} (${issue.target})`, issue.params);
}

function notify(): void {
  const all = getIssues();
  listeners.forEach((listener) => listener(all));
}

/** Tous les problèmes connus (toutes sources confondues), dans l'ordre d'enregistrement des sources. */
export function getIssues(): Issue[] {
  return Array.from(bySource.values()).flat();
}

/**
 * Remplace les problèmes d'une source (ex. `'config'`, `'import'`). Une liste vide retire la source.
 * Retourne `true` si le contenu a changé (aucune notification sinon).
 */
export function setIssues(source: string, issues: Issue[]): boolean {
  const previous = bySource.get(source) ?? [];
  const same =
    previous.length === issues.length &&
    previous.every((issue, i) => JSON.stringify(issue) === JSON.stringify(issues[i]));
  if (same) return false;
  if (issues.length === 0) bySource.delete(source);
  else bySource.set(source, issues);
  issues.forEach(logOnce);
  notify();
  return true;
}

/** Ajoute des problèmes à la source `'misc'` (signalements ponctuels hors recalcul). */
export function pushIssues(issues: Issue[]): void {
  if (issues.length === 0) return;
  setIssues('misc', [...(bySource.get('misc') ?? []), ...issues]);
}

export function clearIssues(): void {
  if (bySource.size === 0) return;
  bySource.clear();
  notify();
}

/** S'abonne aux changements ; retourne la fonction de désabonnement. */
export function subscribeIssues(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Vide tout, y compris la mémoire des messages déjà journalisés (tests uniquement). */
export function resetDiagnostics(): void {
  bySource.clear();
  logged.clear();
  listeners.clear();
}
