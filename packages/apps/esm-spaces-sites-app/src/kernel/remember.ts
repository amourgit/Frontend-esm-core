import { isValidId } from './model';

// =============================================================================
//  MÉMOIRE DE L'ESPACE ACTIF (navigateur) — `EGEN_CTX_REMEMBER`
//
//  L'Espace choisi est retenu entre deux visites (`localStorage`). JAMAIS le site : il est piloté par la navigation.
//  Toute opération est protégée : navigation privée, quota, stockage désactivé — rien ne doit jamais lever.
// =============================================================================

export interface RememberOptions {
  /** `EGEN_CTX_REMEMBER` : faux ⇒ ni lecture ni écriture. */
  enabled: boolean;
}

export const REMEMBER_KEY = 'egen:ctx:space';
type Scope = RememberOptions & {
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
};

const storageOf = (scope: Scope) => {
  try {
    return scope.storage ?? window.localStorage;
  } catch {
    return null; // accès refusé (navigation privée, politique du navigateur)
  }
};

/** L'Espace mémorisé ; `null` si absent, invalide, désactivé ou illisible. */
export function readRememberedSpace(scope: Scope): string | null {
  if (!scope.enabled) return null;
  try {
    const value = storageOf(scope)?.getItem(REMEMBER_KEY) ?? null;
    return isValidId(value) ? value : null;
  } catch {
    return null;
  }
}

/** Mémorise l'Espace actif. Retourne `false` si rien n'a pu être écrit (désactivé, quota, stockage indisponible). */
export function rememberSpace(spaceId: string | null, scope: Scope): boolean {
  if (!scope.enabled) return false;
  try {
    const storage = storageOf(scope);
    if (!storage) return false;
    if (spaceId === null) storage.removeItem(REMEMBER_KEY);
    else storage.setItem(REMEMBER_KEY, spaceId);
    return true;
  } catch {
    return false;
  }
}
