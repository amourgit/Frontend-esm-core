// Persistance des jetons OIDC dans sessionStorage : la session vit le temps de
// l'onglet (comme un cookie de session), jamais en localStorage.

export interface OidcProviderSettings {
  tokenUrl: string;
  clientId: string;
  scope?: string;
  /** URL de retour post-logout (RP-Initiated Logout), si configurée. */
  postLogoutRedirectUri?: string;
}

export interface OidcTokenSet {
  accessToken: string;
  refreshToken: string | null;
  idToken: string | null;
  /** Date d'expiration de l'access token, en epoch ms. */
  expiresAt: number;
  /**
   * Provider OIDC persisté avec les jetons : le bootstrap inline
   * (tools/oidc-bootstrap.js, injecté par serve-prod.mjs avant le bundle
   * shell) en a besoin pour rafraîchir le token AVANT que le chunk lazy de
   * cette app — et donc egen-config.json — ne soit chargé.
   */
  provider?: OidcProviderSettings;
}

const STORAGE_KEY = 'egen.oidc.tokens';

export function loadTokens(): OidcTokenSet | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OidcTokenSet;
    return typeof parsed?.accessToken === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

export function saveTokens(tokens: OidcTokenSet): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
  } catch {
    // stockage indisponible : la session reste valable jusqu'au rechargement
  }
}

export function clearTokens(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignoré
  }
}
