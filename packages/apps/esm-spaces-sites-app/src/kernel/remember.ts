import { isValidId } from './model';

// =============================================================================
//  MÉMOIRE DE L'ESPACE ACTIF (navigateur) — `EGEN_CTX_REMEMBER`
//
//  L'Espace choisi est retenu entre deux visites (`localStorage`). JAMAIS le site : il est piloté par la navigation.
//  Toute opération est protégée : navigation privée, quota, stockage désactivé — rien ne doit jamais lever.
//
//  Avec `EGEN_CTX_TENANT_SCOPED`, la clé est préfixée par le tenant actif : un changement de tenant ne mélange pas les Espaces.
// =============================================================================

export interface RememberOptions {
  /** `EGEN_CTX_REMEMBER` : faux ⇒ ni lecture ni écriture. */
  enabled: boolean;
  /** Tenant actif quand `EGEN_CTX_TENANT_SCOPED` est vrai ; `null`/absent : clé non préfixée. */
  tenantId?: string | null;
}

export const REMEMBER_KEY = 'egen:ctx:space';
/** Préfixe neutre quand le cloisonnement par tenant est demandé mais qu'aucun tenant n'est actif. */
const NO_TENANT = '_';

export function rememberKey(tenantScoped: boolean, tenantId?: string | null): string {
  return tenantScoped ? `egen:ctx:${tenantId || NO_TENANT}:space` : REMEMBER_KEY;
}

type Scope = RememberOptions & {
  tenantScoped?: boolean;
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
};

const storageOf = (scope: Scope) => {
  try {
    return scope.storage ?? window.localStorage;
  } catch {
    return null; // accès refusé (navigation privée, politique du navigateur)
  }
};
const keyOf = (scope: Scope) => rememberKey(!!scope.tenantScoped, scope.tenantId);

/** L'Espace mémorisé ; `null` si absent, invalide, désactivé ou illisible. */
export function readRememberedSpace(scope: Scope): string | null {
  if (!scope.enabled) return null;
  try {
    const value = storageOf(scope)?.getItem(keyOf(scope)) ?? null;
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
    if (spaceId === null) storage.removeItem(keyOf(scope));
    else storage.setItem(keyOf(scope), spaceId);
    return true;
  } catch {
    return false;
  }
}
