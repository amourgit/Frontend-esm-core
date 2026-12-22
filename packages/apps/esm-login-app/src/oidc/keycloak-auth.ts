// Client OIDC minimal pour provider.type === 'oidc' : le SPA appelle
// directement le token endpoint du fournisseur (Resource Owner Password
// Credentials + refresh token) — aucun backend requis, aucun redirect.
// Les jetons sont joints aux appels API via AuthorizationProvider
// (Authorization: Bearer …) et la session est injectée dans sessionStore,
// comme le fait le bypass dev (voir esm-api/dev-auth-bypass.ts).

import allowedLocales from '../../../../../tools/allowed-locales.json';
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
import { sha256Bytes } from './sha256';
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

/** Erreur du token endpoint porteuse du code OAuth (`invalid_grant`, …). */
class OidcTokenError extends Error {
  readonly code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.name = 'OidcTokenError';
    this.code = code;
  }
}

/** Codes OAuth qui signifient « session/moyen de rafraîchissement définitivement mort ». */
const DEFINITIVE_AUTH_ERRORS = new Set(['invalid_grant', 'invalid_client', 'unauthorized_client']);

function isDefinitiveAuthError(err: unknown): boolean {
  return err instanceof OidcTokenError && err.code !== undefined && DEFINITIVE_AUTH_ERRORS.has(err.code);
}

interface JwtClaims {
  sub?: string;
  preferred_username?: string;
  name?: string;
  email?: string;
  locale?: string;
  realm_access?: { roles?: string[] };
  resource_access?: Record<string, { roles?: string[] }>;
  /** Privilèges Egen exposés par un protocol mapper Keycloak (strings ou objets {uuid,name,display}). */
  privileges?: unknown;
  [key: string]: unknown;
}

const MODULE_NAME = '@egen/esm-login-app';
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
    throw new OidcTokenError(
      data.error_description ?? data.error ?? `OIDC token request failed (${response.status})`,
      data.error,
    );
  }
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? null,
    idToken: data.id_token ?? null,
    expiresAt: Date.now() + (data.expires_in ?? 300) * 1000,
  };
}

/**
 * Rôles realm qui confèrent le statut super-utilisateur. La policy par défaut
 * (`esm-api/access-policy`) ne reconnaît que le rôle « System Developer » ; on
 * l'injecte donc dans `user.roles` quand le token porte `admin` ou
 * « System Developer » — les deux sont des rôles realm standards Keycloak.
 */
const SUPERUSER_ROLE = 'System Developer';
const SUPERUSER_ROLE_ALIASES = new Set([SUPERUSER_ROLE, 'admin']);

/** Préfixe des rôles realm mappés en privilèges Egen (`priv:View Entities` → `View Entities`). */
const PRIVILEGE_ROLE_PREFIX = 'priv:';

function normalizePrivilege(value: unknown): { uuid: string; name: string; display: string } | null {
  if (typeof value === 'string' && value) {
    return { uuid: value, name: value, display: value };
  }
  if (value && typeof value === 'object') {
    const v = value as Record<string, unknown>;
    const display = typeof v.display === 'string' ? v.display : typeof v.name === 'string' ? v.name : null;
    if (display) {
      const name = typeof v.name === 'string' ? v.name : display;
      const uuid = typeof v.uuid === 'string' ? v.uuid : display;
      return { uuid, name, display };
    }
  }
  return null;
}

/**
 * Construit la session à partir des jetons OIDC. L'id_token ne porte que les
 * claims d'identité ; `realm_access`/`resource_access`/`privileges` vivent dans
 * l'access_token — on fusionne donc les claims des deux.
 */
function sessionFromTokens(tokens: Pick<OidcTokenSet, 'idToken' | 'accessToken'>, usernameHint?: string): Session {
  const idClaims = tokens.idToken ? decodeJwtPayload(tokens.idToken) : null;
  const accessClaims = tokens.accessToken ? decodeJwtPayload(tokens.accessToken) : null;
  const claims = idClaims ?? accessClaims ?? {};
  const allClaims = [idClaims, accessClaims].filter((c): c is JwtClaims => c !== null);

  const username = claims.preferred_username ?? claims.email ?? usernameHint ?? 'user';
  const display = claims.name ?? username;
  const sub = claims.sub ?? username;

  // Rôles : union des realm_access des deux jetons, dédupliqués.
  const roleNames = [...new Set(allClaims.flatMap((c) => c.realm_access?.roles ?? []))];
  const isSuperUser = roleNames.some((role) => SUPERUSER_ROLE_ALIASES.has(role));
  const roleDisplays = isSuperUser && !roleNames.includes(SUPERUSER_ROLE) ? [...roleNames, SUPERUSER_ROLE] : roleNames;

  // Privilèges : claim `privileges` (protocol mapper Keycloak) + rôles realm
  // préfixés `priv:` (convention sans configuration côté fournisseur).
  const privileges: Array<{ uuid: string; name: string; display: string }> = [];
  for (const claim of allClaims) {
    const raw = claim.privileges;
    for (const item of Array.isArray(raw) ? raw : []) {
      const privilege = normalizePrivilege(item);
      if (privilege) privileges.push(privilege);
    }
  }
  for (const role of roleNames) {
    if (role.startsWith(PRIVILEGE_ROLE_PREFIX)) {
      const displayName = role.slice(PRIVILEGE_ROLE_PREFIX.length);
      if (displayName) privileges.push({ uuid: displayName, name: displayName, display: displayName });
    }
  }
  const uniquePrivileges = [...new Map(privileges.map((p) => [p.display, p])).values()];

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
    allowedLocales: ALLOWED_LOCALES,
    user: {
      uuid: sub,
      display,
      username,
      systemId: username,
      locale,
      allowedLocales: ALLOWED_LOCALES,
      userProperties: null,
      person: { uuid: sub, display, links: [] },
      privileges: uniquePrivileges,
      roles: roleDisplays.map((role) => ({ uuid: role, display: role, name: role, links: [] })),
      retired: false,
      allRoles: [],
      allPrivileges: uniquePrivileges,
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
    provider: {
      tokenUrl: provider.tokenUrl,
      clientId: provider.clientId,
      scope: provider.scope,
      postLogoutRedirectUri: provider.postLogoutRedirectUri,
    },
  });
  return injectSession(sessionFromTokens(tokens, username));
}

// Anti-recouvrement : le watchdog, le refresh à l'expiration de l'access token
// et le retry 401 d'egenFetch peuvent tous demander un refresh en même temps.
// Avec rotation des refresh tokens, deux grants concurrents feraient échouer le
// second (jeton déjà consommé) → faux logout. On partage une seule promesse.
type RefreshHolder = Window & { __egenOidcRefresh?: Promise<OidcTokenSet> | null };

function refreshTokens(provider: OidcProviderConfig): Promise<OidcTokenSet> {
  const holder = window as RefreshHolder;
  holder.__egenOidcRefresh ??= doRefreshTokens(provider).finally(() => {
    holder.__egenOidcRefresh = null;
  });
  return holder.__egenOidcRefresh;
}

async function doRefreshTokens(provider: OidcProviderConfig): Promise<OidcTokenSet> {
  const stored = loadTokens();
  if (!stored?.refreshToken) {
    throw new Error('No OIDC refresh token available');
  }
  const tokens = await requestTokens(provider, {
    grant_type: 'refresh_token',
    refresh_token: stored.refreshToken,
  });
  // Déconnexion survenue pendant la requête : le résultat est jeté.
  if (loadTokens()?.refreshToken !== stored.refreshToken) {
    throw new Error('OIDC session ended during refresh');
  }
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
 * Logout OIDC : efface les jetons et repasse sessionStore en non authentifié,
 * puis notifie le fournisseur via son end_session_endpoint (RP-Initiated
 * Logout) — la session SSO meurt côté serveur au lieu de survivre jusqu'au
 * timeout realm. Le fournisseur redirige ensuite vers post_logout_redirect_uri.
 */
export function oidcLogout(): boolean {
  const tokens = loadTokens();
  // Posé AVANT de vider la session : les gardes qui réagissent à la déconnexion ne doivent ni relancer un SSO
  // silencieux (la session fournisseur vit encore) ni annuler la navigation vers end_session.
  logoutPending = true;
  resetSession();
  const redirecting = notifyProviderLogout(tokens);
  logoutPending = redirecting;
  return redirecting;
}

/** Vrai entre le départ vers end_session et le déchargement de la page. */
let logoutPending = false;

function defaultPostLogoutRedirectUri(): string {
  try {
    // Racine du déploiement : la connexion est hors dimension et l'adresse doit être celle déclarée au fournisseur.
    const spaBase = (window as { spaBase?: string }).spaBase ?? '';
    return `${window.location.origin}${spaBase.replace(/\/$/, '')}/login`;
  } catch {
    return '';
  }
}

/**
 * Déclenche le RP-Initiated Logout auprès du fournisseur (navigation pleine
 * page — l'endpoint répond par une redirection). Best-effort : toute erreur
 * est ignorée, le logout local a déjà eu lieu.
 */
function notifyProviderLogout(tokens: OidcTokenSet | null): boolean {
  const provider = tokens?.provider;
  if (!tokens?.idToken || !provider?.tokenUrl || typeof window === 'undefined') return false;

  try {
    const endSession = new URL(provider.tokenUrl);
    endSession.pathname = endSession.pathname.replace(/\/token\/?$/, '/logout');
    endSession.search = '';
    endSession.hash = '';

    const params = new URLSearchParams({ id_token_hint: tokens.idToken, client_id: provider.clientId });
    const redirectUri = provider.postLogoutRedirectUri || defaultPostLogoutRedirectUri();
    if (redirectUri) params.set('post_logout_redirect_uri', redirectUri);

    window.location.assign(`${endSession.origin}${endSession.pathname}?${params.toString()}`);
    return true;
  } catch {
    // best-effort : le logout local a déjà eu lieu
    return false;
  }
}

// ─── Watchdog de session OIDC ────────────────────────────────────────────────
//
//  Les access tokens sont des JWT autonomes : une révocation ne les invalide
//  pas localement. Le watchdog interroge l'endpoint userinfo, qui vérifie la
//  session côté fournisseur SANS la prolonger (un refresh périodique la
//  garderait vivante indéfiniment et annulerait le délai d'inactivité).
//  401 → un refresh tranche ; `invalid_grant` → session terminée. Une panne
//  réseau ne déconnecte pas.

/** Intervalle par défaut du watchdog (ms) — surchargeable via `provider.sessionCheckIntervalMs`. */
const DEFAULT_SESSION_CHECK_INTERVAL_MS = 60_000;

function endSessionIfDead(err: unknown): void {
  if (isDefinitiveAuthError(err)) resetSession();
}

async function checkSession(provider: OidcProviderConfig): Promise<void> {
  const tokens = loadTokens();
  if (!tokens) return;
  if (tokens.expiresAt - EXPIRY_MARGIN_MS <= Date.now()) {
    await refreshTokens(provider);
    return;
  }
  const response = await fetch(provider.tokenUrl.replace(/\/token\/?$/, '/userinfo'), {
    headers: { Authorization: `Bearer ${tokens.accessToken}` },
  });
  if (response.status === 401 && loadTokens()?.accessToken === tokens.accessToken) {
    await refreshTokens(provider);
  }
}

function startOidcSessionWatchdog(provider: OidcProviderConfig, intervalMs: number): void {
  // `<= 0` désactive explicitement la vérification périodique.
  if (!Number.isFinite(intervalMs) || intervalMs <= 0 || typeof window === 'undefined') return;

  const check = () => void checkSession(provider).catch(endSessionIfDead);
  setInterval(check, intervalMs);
  // Retour sur l'onglet : vérification immédiate (les minuteries d'arrière-plan sont ralenties).
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) check();
  });
}

// ─── Authorization Code + PKCE (provider.flow === 'redirect') ────────────────
//
//  Le formulaire local reste sur 'password' (ROPC). En 'redirect', la
//  connexion passe par le navigateur : le SPA envoie l'utilisateur sur le
//  authorization endpoint du fournisseur (PKCE + state + nonce), qui le
//  ramène sur la route /login/callback avec un code à échanger.
//  startSilentOidcLogin() tente la même chose en prompt=none dans une iframe
//  cachée : si le fournisseur a déjà une session SSO, le code revient sans UI.

const PKCE_STORAGE_KEY = 'egen.oidc.pkce';
/** `source` des messages postMessage émis par la page callback chargée dans l'iframe silencieuse. */
export const SILENT_CALLBACK_SOURCE = 'egen-oidc-callback';
/** Durée de vie d'une transaction PKCE (ms) — au-delà, on la considère périmée. */
const PKCE_TRANSACTION_TTL_MS = 10 * 60 * 1000;

interface PkceTransaction {
  state: string;
  nonce: string;
  verifier: string;
  redirectUri: string;
  /** true = tentative silencieuse (iframe prompt=none), le code revient par postMessage. */
  silent: boolean;
  createdAt: number;
}

function base64UrlEncode(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function randomUrlToken(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

function pkceChallenge(verifier: string): string {
  // SHA-256 pur JS : crypto.subtle est indisponible hors contexte sécurisé (HTTP).
  return base64UrlEncode(sha256Bytes(verifier));
}

function loadPkceTransaction(): PkceTransaction | null {
  try {
    const raw = window.sessionStorage.getItem(PKCE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PkceTransaction;
    if (!parsed?.state || !parsed?.verifier || Date.now() - parsed.createdAt > PKCE_TRANSACTION_TTL_MS) {
      clearPkceTransaction();
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function savePkceTransaction(txn: PkceTransaction): void {
  try {
    window.sessionStorage.setItem(PKCE_STORAGE_KEY, JSON.stringify(txn));
  } catch {
    // stockage indisponible : le flow redirect ne peut pas aboutir
  }
}

function clearPkceTransaction(): void {
  try {
    window.sessionStorage.removeItem(PKCE_STORAGE_KEY);
  } catch {
    // ignoré
  }
}

/** Endpoints déduits du tokenUrl (`…/protocol/openid-connect/token` → `/auth`, `/logout`). */
function oidcEndpoints(provider: OidcProviderConfig): { authorizeUrl: string; endSessionUrl: string } {
  const token = new URL(provider.tokenUrl);
  const base = token.href.replace(/\/token\/?$/, '');
  return { authorizeUrl: `${base}/auth`, endSessionUrl: `${base}/logout` };
}

/** URL de callback du flow redirect : sous la base du SPA, routée par root.component. */
function redirectCallbackUri(): string {
  const spaBase = (window as { spaBase?: string }).spaBase ?? '';
  return `${window.location.origin}${spaBase.replace(/\/$/, '')}/login/callback`;
}

function providerSettings(provider: OidcProviderConfig) {
  return {
    tokenUrl: provider.tokenUrl,
    clientId: provider.clientId,
    scope: provider.scope,
    postLogoutRedirectUri: provider.postLogoutRedirectUri,
  };
}

/** Prépare une transaction PKCE et l'URL d'autorisation correspondante (synchrone : `window.open` l'exige). */
function createAuthorizationRequest(
  provider: OidcProviderConfig,
  silent: boolean,
): { txn: PkceTransaction; url: string } {
  const txn: PkceTransaction = {
    state: randomUrlToken(24),
    nonce: randomUrlToken(24),
    verifier: randomUrlToken(48),
    redirectUri: redirectCallbackUri(),
    silent,
    createdAt: Date.now(),
  };
  const params = new URLSearchParams({
    client_id: provider.clientId,
    redirect_uri: txn.redirectUri,
    response_type: 'code',
    scope: provider.scope || 'openid profile email',
    state: txn.state,
    nonce: txn.nonce,
    code_challenge: pkceChallenge(txn.verifier),
    code_challenge_method: 'S256',
  });
  if (silent) params.set('prompt', 'none');
  return { txn, url: `${oidcEndpoints(provider).authorizeUrl}?${params.toString()}` };
}

interface CallbackMessage {
  source?: string;
  state?: string;
  code?: string;
  error?: string;
}

/** Message de la page callback attendue : même origine, bonne fenêtre, bon `state`. */
function callbackMessage(event: MessageEvent, state: string, from: Window | null): CallbackMessage | null {
  if (event.origin !== window.location.origin || (from && event.source !== from)) return null;
  const data = event.data as CallbackMessage | null;
  return data?.source === SILENT_CALLBACK_SOURCE && data.state === state ? data : null;
}

/**
 * Flow redirect : navigation pleine page, ou tentative silencieuse (`prompt=none`)
 * dans une iframe cachée.
 */
export async function startOidcRedirect(provider: OidcProviderConfig, opts?: { silent?: boolean }): Promise<void> {
  if (logoutPending) return;
  const silent = opts?.silent === true;
  const { txn, url } = createAuthorizationRequest(provider, silent);

  if (!silent) {
    savePkceTransaction(txn);
    window.location.assign(url);
    return;
  }

  // La transaction reste en mémoire : une tentative silencieuse qui expire ne peut pas effacer celle d'une
  // connexion interactive lancée entre-temps.
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:absolute;width:0;height:0;border:0;visibility:hidden;';
  frame.src = url;
  document.body.appendChild(frame);

  const cleanup = () => {
    window.removeEventListener('message', onMessage);
    frame.remove();
    clearTimeout(timer);
  };
  const timer = setTimeout(cleanup, 15_000);
  const onMessage = (event: MessageEvent) => {
    const data = callbackMessage(event, txn.state, null);
    if (!data) return;
    cleanup();
    // Une connexion aboutie entre-temps (popup) prime sur la sonde.
    if (data.code && !loadTokens()) {
      void exchangeAuthorizationCode(provider, data.code, txn).catch(() => undefined);
    }
  };
  window.addEventListener('message', onMessage);
}

const POPUP_WIDTH = 480;
const POPUP_HEIGHT = 640;

export type OidcPopupResult = 'signed-in' | 'cancelled' | 'redirected';

let popupLogin: { window: Window; result: Promise<OidcPopupResult> } | null = null;

/**
 * Connexion interactive dans une petite fenêtre centrée sur l'onglet courant, qui n'est pas rechargé.
 * À appeler directement depuis le clic. Fenêtre bloquée par le navigateur : repli sur la redirection pleine page.
 */
export function oidcPopupLogin(provider: OidcProviderConfig): Promise<OidcPopupResult> {
  if (logoutPending) return Promise.resolve('cancelled');
  if (popupLogin && !popupLogin.window.closed) {
    popupLogin.window.focus();
    return popupLogin.result;
  }

  const { txn, url } = createAuthorizationRequest(provider, false);
  const left = Math.round(window.screenX + Math.max(0, (window.outerWidth - POPUP_WIDTH) / 2));
  const top = Math.round(window.screenY + Math.max(0, (window.outerHeight - POPUP_HEIGHT) / 2));
  const popup = window.open(
    url,
    'egen-sso',
    `popup=yes,width=${POPUP_WIDTH},height=${POPUP_HEIGHT},left=${left},top=${top}`,
  );
  if (!popup) {
    savePkceTransaction(txn);
    window.location.assign(url);
    return Promise.resolve('redirected');
  }
  popup.focus();

  const result = new Promise<OidcPopupResult>((resolve, reject) => {
    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      clearInterval(closedPoll);
      popupLogin = null;
    };
    const onMessage = (event: MessageEvent) => {
      const data = callbackMessage(event, txn.state, popup);
      if (!data) return;
      cleanup();
      popup.close();
      if (!data.code) {
        reject(new OidcTokenError(data.error ?? 'OIDC sign-in failed'));
        return;
      }
      exchangeAuthorizationCode(provider, data.code, txn).then(() => resolve('signed-in'), reject);
    };
    const closedPoll = setInterval(() => {
      if (!popup.closed) return;
      cleanup();
      resolve('cancelled');
    }, 500);
    window.addEventListener('message', onMessage);
  });
  popupLogin = { window: popup, result };
  return result;
}

/**
 * Échange un code d'autorisation contre des jetons (PKCE), mémorise le
 * provider pour le bootstrap/refresh et injecte la session — même contrat
 * que oidcPasswordLogin.
 */
async function exchangeAuthorizationCode(
  provider: OidcProviderConfig,
  code: string,
  txn: PkceTransaction,
): Promise<SessionStore> {
  const tokens = await requestTokens(provider, {
    grant_type: 'authorization_code',
    code,
    redirect_uri: txn.redirectUri,
    client_id: provider.clientId,
    code_verifier: txn.verifier,
  });
  clearPkceTransaction();

  // Le nonce lie l'id_token à cette transaction : s'il est présent et
  // différent, ce n'est pas notre flux (réponse injectée).
  const idClaims = tokens.idToken ? decodeJwtPayload(tokens.idToken) : null;
  if (idClaims?.nonce !== undefined && idClaims.nonce !== txn.nonce) {
    resetSession();
    throw new OidcTokenError('OIDC nonce mismatch');
  }

  saveTokens({ ...tokens, provider: providerSettings(provider) });
  return injectSession(sessionFromTokens(tokens));
}

/**
 * Point d'entrée de la route /login/callback : lit code/state dans l'URL,
 * les échange, puis renvoie la session. À appeler uniquement en navigation
 * pleine page — en iframe, le composant callback se contente de relayer le
 * code au parent (postMessage) sans échange.
 */
export async function completeOidcRedirect(provider: OidcProviderConfig): Promise<SessionStore> {
  const params = new URLSearchParams(window.location.search);
  const error = params.get('error');
  const code = params.get('code');
  const state = params.get('state');
  if (error || !code || !state) {
    throw new OidcTokenError(params.get('error_description') ?? error ?? 'Missing OIDC callback parameters');
  }
  const txn = loadPkceTransaction();
  if (!txn || txn.state !== state) {
    throw new OidcTokenError('OIDC state mismatch');
  }
  return exchangeAuthorizationCode(provider, code, txn);
}

/**
 * La page callback doit-elle seulement relayer le code à la fenêtre qui l'a demandé ?
 * Oui en iframe (sonde silencieuse), ou en popup : la transaction est alors en mémoire chez l'ouvreur.
 * Un onglet revenu d'une redirection pleine page détient, lui, sa transaction.
 */
export function oidcCallbackTarget(state: string | null): Window | null {
  if (window.self !== window.top) return window.parent;
  return window.opener && loadPkceTransaction()?.state !== state ? (window.opener as Window) : null;
}

// ─── Interception du session endpoint ────────────────────────────────────────
// Sans backend, GET /session renverrait 502 et l'erreur serait rapportée en
// async (toast + session marquée en échec). Comme le bypass dev, on répond
// nous-mêmes : la session est celle des jetons OIDC, ou {authenticated:false}.

let _sessionFetchIntercepted = false;

/**
 * Langues proposées dans le modal : toutes celles qui ont des fichiers de traduction (source unique :
 * `tools/allowed-locales.json`, vérifiée par un test contre `@egen-civitas/esm-translations`). Sans backend, la
 * session OIDC ne peut pas les recevoir d'ailleurs.
 */
const ALLOWED_LOCALES: string[] = allowedLocales;

/** Mémorise la langue choisie (valable pour la session OIDC locale). `false` si ce n'est pas une locale. */
function rememberLocale(locale: unknown): boolean {
  if (typeof locale !== 'string' || !locale) return false;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // stockage indisponible : la langue reste valable jusqu'au rechargement
  }
  return true;
}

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
    } catch (err) {
      endSessionIfDead(err);
      return LOGGED_OUT_SESSION as Session;
    }
  }
  return sessionFromTokens(tokens);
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
      if (method === 'POST') rememberLocale((await readJsonBody(input, init))?.locale);

      return jsonResponse(await currentOidcSession(provider));
    }

    // POST /user/<uuid> { userProperties: { defaultLocale } } : c'est ce qu'envoie le modal de langue (case « langue par
    // défaut », cochée d'office). Sans backend, rien ne le retient : on le mémorise ici, comme POST /session, sinon la
    // langue retombe sur celle du jeton (« fr ») au rechargement.
    const userUpdate = method === 'POST' ? /\/user\/([^/?#]+)\/?(?:[?#].*)?$/.exec(url) : null;
    if (userUpdate) {
      const userProperties = (await readJsonBody(input, init))?.userProperties as Record<string, unknown> | undefined;
      if (userProperties && rememberLocale(userProperties.defaultLocale)) {
        return jsonResponse({ uuid: decodeURIComponent(userUpdate[1]), userProperties });
      }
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
      let tokens = loadTokens();
      if (tokens && tokens.expiresAt - EXPIRY_MARGIN_MS <= Date.now()) {
        try {
          tokens = await refreshTokens(provider);
        } catch (err) {
          endSessionIfDead(err);
          return null;
        }
      }
      return tokens ? `Bearer ${tokens.accessToken}` : null;
    },
    refresh: async () => {
      try {
        await refreshTokens(provider);
        return true;
      } catch (err) {
        endSessionIfDead(err);
        return false;
      }
    },
  });

  // Détection de révocation : tant que l'access token est valide, /session est
  // répondu localement — le watchdog sonde le fournisseur via le refresh grant.
  startOidcSessionWatchdog(provider, provider.sessionCheckIntervalMs ?? DEFAULT_SESSION_CHECK_INTERVAL_MS);

  const tokens = loadTokens();
  if (!tokens) return;

  let current = tokens;
  if (current.expiresAt - EXPIRY_MARGIN_MS <= Date.now()) {
    try {
      current = await refreshTokens(provider);
    } catch (err) {
      endSessionIfDead(err);
      return;
    }
  }
  injectSession(sessionFromTokens(current));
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
