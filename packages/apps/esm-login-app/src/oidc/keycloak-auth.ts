// Client OIDC minimal pour provider.type === 'oidc' : le SPA appelle
// directement le token endpoint du fournisseur (Resource Owner Password
// Credentials + refresh token) — aucun backend requis, aucun redirect.
// Les jetons sont joints aux appels API via AuthorizationProvider
// (Authorization: Bearer …) et la session est injectée dans sessionStore,
// comme le fait le bypass dev (voir esm-api/dev-auth-bypass.ts).

import {
  clearCurrentUser,
  getConfigStore,
  sessionEndpoint,
  sessionStore,
  setAuthorizationProvider,
  type Session,
  type SessionStore,
} from '@egen-civitas/esm-framework';
import { type ConfigSchema } from '../config-schema';
import { clearTokens, loadTokens, saveTokens, type OidcTokenSet } from './token-store';

type OidcProviderConfig = ConfigSchema['provider'];

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  id_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface JwtClaims {
  sub?: string;
  preferred_username?: string;
  name?: string;
  email?: string;
  locale?: string;
  realm_access?: { roles?: string[] };
  resource_access?: Record<string, { roles?: string[] }>;
  [key: string]: unknown;
}

const MODULE_NAME = '@egen-civitas/esm-login-app';
/** Marge avant expiration pour considérer un access token périmé. */
const EXPIRY_MARGIN_MS = 30_000;
/** Préférence de langue choisie via POST /session { locale } (persistée localement). */
const LOCALE_STORAGE_KEY = 'egen.oidc.locale';
const LOGGED_OUT_SESSION = { authenticated: false, sessionId: '' };

function decodeJwtPayload(jwt: string): JwtClaims | null {
  try {
    const payload = jwt.split('.')[1];
    const base64 = payload.replaceAll('-', '+').replaceAll('_', '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    return JSON.parse(atob(padded)) as JwtClaims;
  } catch {
    return null;
  }
}

async function requestTokens(provider: OidcProviderConfig, params: Record<string, string>): Promise<OidcTokenSet> {
  const body = new URLSearchParams({ client_id: provider.clientId, ...params });
  const response = await fetch(provider.tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const data = (await response.json().catch(() => ({}))) as TokenResponse;
  if (!response.ok || !data.access_token) {
    throw new Error(data.error_description ?? data.error ?? `OIDC token request failed (${response.status})`);
  }
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? null,
    idToken: data.id_token ?? null,
    expiresAt: Date.now() + (data.expires_in ?? 300) * 1000,
  };
}

function sessionFromIdToken(idToken: string | null, usernameHint?: string): Session {
  const claims = (idToken ? decodeJwtPayload(idToken) : null) ?? {};
  const username = claims.preferred_username ?? claims.email ?? usernameHint ?? 'user';
  const display = claims.name ?? username;
  const roles = claims.realm_access?.roles ?? [];
  const sub = claims.sub ?? username;

  const localeOverride = (() => {
    try {
      return window.localStorage.getItem(LOCALE_STORAGE_KEY);
    } catch {
      return null;
    }
  })();
  const locale = localeOverride ?? claims.locale ?? 'fr';

  return {
    authenticated: true,
    sessionId: `oidc-${sub}`,
    locale,
    allowedLocales: ['fr', 'en'],
    user: {
      uuid: sub,
      display,
      username,
      systemId: username,
      locale,
      allowedLocales: ['fr', 'en'],
      userProperties: null,
      person: { uuid: sub, display, links: [] },
      privileges: [],
      roles: roles.map((role) => ({ uuid: role, display: role, name: role, links: [] })),
      retired: false,
      allRoles: [],
      allPrivileges: [],
    },
  };
}

function injectSession(session: Session): SessionStore {
  const store: SessionStore = { loaded: true, session };
  sessionStore.setState(store);
  return store;
}

function resetSession(): void {
  clearTokens();
  clearCurrentUser();
}

/**
 * Login par Resource Owner Password Credentials : échange login/mot de passe
 * contre des jetons directement auprès du fournisseur OIDC, puis injecte la
 * session dans sessionStore (même contrat que le backend /session).
 */
export async function oidcPasswordLogin(
  username: string,
  password: string,
  provider: OidcProviderConfig,
): Promise<SessionStore> {
  const tokens = await requestTokens(provider, {
    grant_type: 'password',
    username,
    password,
    scope: provider.scope || 'openid profile email',
  });
  saveTokens({
    ...tokens,
    provider: { tokenUrl: provider.tokenUrl, clientId: provider.clientId, scope: provider.scope },
  });
  return injectSession(sessionFromIdToken(tokens.idToken, username));
}

async function refreshTokens(provider: OidcProviderConfig): Promise<OidcTokenSet> {
  const stored = loadTokens();
  if (!stored?.refreshToken) {
    throw new Error('No OIDC refresh token available');
  }
  const tokens = await requestTokens(provider, {
    grant_type: 'refresh_token',
    refresh_token: stored.refreshToken,
  });
  // Keycloak peut ne pas renvoyer d'id_token au refresh : on conserve l'ancien.
  // Le provider est conservé aussi : c'est lui qui permet au bootstrap inline
  // (avant chargement de cette app) de rejouer ce refresh au prochain boot.
  saveTokens({
    ...tokens,
    idToken: tokens.idToken ?? stored.idToken,
    refreshToken: tokens.refreshToken ?? stored.refreshToken,
    provider: stored.provider,
  });
  return loadTokens() ?? tokens;
}

/**
 * Logout local : efface les jetons et repasse sessionStore en non authentifié.
 * Aucun appel réseau — le fournisseur n'est pas notifié (pas de session
 * serveur à fermer côté SPA).
 */
export function oidcLogout(): void {
  resetSession();
}

// ─── Interception du session endpoint ────────────────────────────────────────
// Sans backend, GET /session renverrait 502 et l'erreur serait rapportée en
// async (toast + session marquée en échec). Comme le bypass dev, on répond
// nous-mêmes : la session est celle des jetons OIDC, ou {authenticated:false}.

let _sessionFetchIntercepted = false;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** Session courante : refresh si l'access token a expiré, sinon non authentifié. */
async function currentOidcSession(provider: OidcProviderConfig): Promise<Session> {
  let tokens = loadTokens();
  if (!tokens) return LOGGED_OUT_SESSION as Session;

  if (tokens.expiresAt - EXPIRY_MARGIN_MS <= Date.now()) {
    try {
      tokens = await refreshTokens(provider);
    } catch {
      resetSession();
      return LOGGED_OUT_SESSION as Session;
    }
  }
  return sessionFromIdToken(tokens.idToken);
}

async function readJsonBody(input: RequestInfo | URL, init?: RequestInit): Promise<Record<string, unknown> | null> {
  try {
    const raw =
      typeof init?.body === 'string' ? init.body : input instanceof Request ? await input.clone().text() : null;
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * Intercepte window.fetch pour le session endpoint et répond avec la session
 * OIDC locale — aucun appel réseau vers un backend inexistant. Doit être
 * installé une fois, au plus tôt (initOidcAuth).
 */
export function interceptOidcSessionFetch(provider: OidcProviderConfig): void {
  if (_sessionFetchIntercepted || typeof window === 'undefined') return;
  _sessionFetchIntercepted = true;

  const originalFetch = window.fetch.bind(window);

  window.fetch = async function oidcSessionFetch(input, init) {
    const url = typeof input === 'string' ? input : input instanceof Request ? input.url : String(input);
    const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();

    if (url.includes(sessionEndpoint) || url.includes('/ws/rest/v1/session')) {
      if (method === 'DELETE') {
        resetSession();
        return new Response(null, { status: 204 });
      }

      // POST /session { locale } (changement de langue) : on mémorise le choix.
      if (method === 'POST') {
        const locale = (await readJsonBody(input, init))?.locale;
        if (typeof locale === 'string' && locale) {
          try {
            window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
          } catch {
            // stockage indisponible : la langue reste valable jusqu'au rechargement
          }
        }
      }

      return jsonResponse(await currentOidcSession(provider));
    }

    return originalFetch(input, init);
  };
}

/**
 * Installe tout le dispositif OIDC pour un provider déjà résolu : interception
 * de /session, Bearer sur egenFetch, restauration de session depuis les
 * jetons persistés (refresh si nécessaire).
 */
async function installOidcAuth(provider: OidcProviderConfig): Promise<void> {
  // Le SPA répond lui-même à /session (pas de backend) — installé avant tout
  // le reste pour que les prochains refetchCurrentUser() ne tapent jamais
  // le réseau.
  interceptOidcSessionFetch(provider);

  setAuthorizationProvider({
    getAuthorization: async () => {
      const tokens = loadTokens();
      if (!tokens || tokens.expiresAt - EXPIRY_MARGIN_MS <= Date.now()) return null;
      return `Bearer ${tokens.accessToken}`;
    },
    refresh: async () => {
      try {
        await refreshTokens(provider);
        return true;
      } catch {
        resetSession();
        return false;
      }
    },
  });

  const tokens = loadTokens();
  if (!tokens) return;

  let current = tokens;
  if (current.expiresAt - EXPIRY_MARGIN_MS <= Date.now()) {
    try {
      current = await refreshTokens(provider);
    } catch {
      resetSession();
      return;
    }
  }
  injectSession(sessionFromIdToken(current.idToken));
}

/**
 * Surveille la config du module et installe le dispositif OIDC dès que
 * provider.type === 'oidc'. La config runtime (egen-config.json) peut
 * arriver APRÈS le premier rendu avec les défauts du schéma — d'où un
 * abonnement au store plutôt qu'un getConfig() one-shot qui résoudrait trop
 * tôt avec provider.type === 'basic'. No-op si le provider n'est jamais 'oidc'.
 */
export function initOidcAuth(moduleName: string): void {
  const store = getConfigStore(moduleName);
  let installed = false;
  let unsubscribe: (() => void) | undefined;

  const tryInstall = () => {
    if (installed) return;
    const state = store.getState();
    if (!state?.loaded) return;
    const provider = (state.config as ConfigSchema | undefined)?.provider;
    if (provider?.type !== 'oidc') return;
    installed = true;
    unsubscribe?.();
    void installOidcAuth(provider);
  };

  tryInstall();
  unsubscribe = store.subscribe(tryInstall);
}
