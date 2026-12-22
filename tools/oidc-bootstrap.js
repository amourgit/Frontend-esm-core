// =============================================================================
//  Bootstrap OIDC inline — injecté dans index.html par serve-prod.mjs AVANT le
//  bundle du shell (voir tools/serve-prod.mjs).
//
//  POURQUOI : le shell appelle setupApiModule() → refetchCurrentUser() →
//  GET /session dès le boot, alors que le chunk lazy d'@egen/esm-login-app
//  (qui installe normalement l'interception via initOidcAuth) n'est pas encore
//  chargé — et peut ne JAMAIS l'être sur une route protégée. Sans ce script,
//  le premier /session tape le vrai backend (502), la session est marquée
//  non authentifiée et le guard de routing renvoie vers /login à chaque
//  rafraîchissement.
//
//  Ce script rejoue, en JS vanilla et sans dépendance, la même logique que
//  packages/apps/esm-login-app/src/oidc/keycloak-auth.ts :
//    - GET/POST/DELETE /ws/rest/v1/session répondus depuis sessionStorage
//      (jetons OIDC persistés au login, provider inclus pour le refresh) ;
//    - Authorization: Bearer posé sur les appels API same-origin tant que
//      l'AuthorizationProvider du module login n'est pas installé (il prend
//      le relais ensuite — la duplication est volontaire et sans conflit :
//      interceptOidcSessionFetch s'enroule par-dessus ce wrapper).
//
//  ATTENTION : si la forme de la Session ou les clés sessionStorage changent,
//  mettre à jour les DEUX côtés (keycloak-auth.ts / token-store.ts et ici).
// =============================================================================
(function () {
  'use strict';
  if (window.__egenOidcBootstrap) return;
  window.__egenOidcBootstrap = true;

  // Langues proposées dans le modal : injectées par serve-prod (tools/allowed-locales.json), repli fr/en.
  var ALLOWED_LOCALES =
    window.egenAllowedLocales && window.egenAllowedLocales.length ? window.egenAllowedLocales : ['fr', 'en'];

  var STORAGE_KEY = 'egen.oidc.tokens';
  var LOCALE_KEY = 'egen.oidc.locale';
  var EXPIRY_MARGIN_MS = 30000;
  var SESSION_PATH = '/ws/rest/v1/session';
  var API_PATH = '/ws/';
  var LOGGED_OUT = { authenticated: false, sessionId: '' };

  function storage() {
    try {
      return window.sessionStorage;
    } catch (e) {
      return null;
    }
  }

  function loadTokens() {
    var s = storage();
    if (!s) return null;
    try {
      var t = JSON.parse(s.getItem(STORAGE_KEY));
      return t && typeof t.accessToken === 'string' ? t : null;
    } catch (e) {
      return null;
    }
  }

  function saveTokens(t) {
    var s = storage();
    if (!s) return;
    try {
      s.setItem(STORAGE_KEY, JSON.stringify(t));
    } catch (e) {
      /* stockage indisponible : session valable jusqu'au rechargement */
    }
  }

  function clearTokens() {
    var s = storage();
    if (!s) return;
    try {
      s.removeItem(STORAGE_KEY);
    } catch (e) {
      /* ignoré */
    }
  }

  function decodeJwtPayload(jwt) {
    try {
      var payload = jwt.split('.')[1];
      var base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
      var pad = (4 - (base64.length % 4)) % 4;
      var padded = base64 + new Array(pad + 1).join('=');
      return JSON.parse(atob(padded));
    } catch (e) {
      return null;
    }
  }

  // Miroir de sessionFromTokens() dans keycloak-auth.ts — ne pas diverger.
  var SUPERUSER_ROLE = 'System Developer';
  var SUPERUSER_ROLE_ALIASES = { 'System Developer': true, admin: true };
  var PRIVILEGE_ROLE_PREFIX = 'priv:';

  function normalizePrivilege(value) {
    if (typeof value === 'string' && value) {
      return { uuid: value, name: value, display: value };
    }
    if (value && typeof value === 'object') {
      var display =
        typeof value.display === 'string' ? value.display : typeof value.name === 'string' ? value.name : null;
      if (display) {
        return {
          uuid: typeof value.uuid === 'string' ? value.uuid : display,
          name: typeof value.name === 'string' ? value.name : display,
          display: display,
        };
      }
    }
    return null;
  }

  function sessionFromTokens(tokens) {
    var idClaims = tokens.idToken ? decodeJwtPayload(tokens.idToken) : null;
    var accessClaims = tokens.accessToken ? decodeJwtPayload(tokens.accessToken) : null;
    var allClaims = [];
    if (idClaims) allClaims.push(idClaims);
    if (accessClaims) allClaims.push(accessClaims);
    var claims = idClaims || accessClaims || {};

    var username = claims.preferred_username || claims.email || 'user';
    var display = claims.name || username;
    var sub = claims.sub || username;

    // Rôles : union des realm_access des deux jetons, dédupliqués.
    var roleSet = {};
    var roleNames = [];
    allClaims.forEach(function (c) {
      var roles = (c.realm_access && c.realm_access.roles) || [];
      roles.forEach(function (role) {
        if (!roleSet[role]) {
          roleSet[role] = true;
          roleNames.push(role);
        }
      });
    });
    var isSuperUser = roleNames.some(function (role) {
      return SUPERUSER_ROLE_ALIASES[role] === true;
    });
    var roleDisplays = roleNames.slice();
    if (isSuperUser && roleNames.indexOf(SUPERUSER_ROLE) === -1) {
      roleDisplays.push(SUPERUSER_ROLE);
    }

    // Privilèges : claim `privileges` + rôles realm préfixés `priv:`.
    var privileges = [];
    var seen = {};
    function addPrivilege(p) {
      if (p && !seen[p.display]) {
        seen[p.display] = true;
        privileges.push(p);
      }
    }
    allClaims.forEach(function (c) {
      var raw = c.privileges;
      if (Array.isArray(raw)) {
        raw.forEach(function (item) {
          addPrivilege(normalizePrivilege(item));
        });
      }
    });
    roleNames.forEach(function (role) {
      if (role.indexOf(PRIVILEGE_ROLE_PREFIX) === 0) {
        var displayName = role.slice(PRIVILEGE_ROLE_PREFIX.length);
        if (displayName) addPrivilege({ uuid: displayName, name: displayName, display: displayName });
      }
    });

    var localeOverride = null;
    try {
      localeOverride = window.localStorage.getItem(LOCALE_KEY);
    } catch (e) {
      /* ignoré */
    }
    var locale = localeOverride || claims.locale || 'fr';

    return {
      authenticated: true,
      sessionId: 'oidc-' + sub,
      locale: locale,
      allowedLocales: ALLOWED_LOCALES,
      user: {
        uuid: sub,
        display: display,
        username: username,
        systemId: username,
        locale: locale,
        allowedLocales: ALLOWED_LOCALES,
        userProperties: null,
        person: { uuid: sub, display: display, links: [] },
        privileges: privileges,
        roles: roleDisplays.map(function (role) {
          return { uuid: role, display: role, name: role, links: [] };
        }),
        retired: false,
        allRoles: [],
        allPrivileges: privileges,
      },
    };
  }

  function jsonResponse(body) {
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  function requestTokens(provider, params) {
    var body = new URLSearchParams({ client_id: provider.clientId });
    for (var k in params) body.set(k, params[k]);
    return fetch(provider.tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body,
    }).then(function (res) {
      return res
        .json()
        .catch(function () {
          return {};
        })
        .then(function (data) {
          if (!res.ok || !data.access_token) {
            throw new Error(data.error_description || data.error || 'OIDC token request failed (' + res.status + ')');
          }
          return {
            accessToken: data.access_token,
            refreshToken: data.refresh_token || null,
            idToken: data.id_token || null,
            expiresAt: Date.now() + (data.expires_in || 300) * 1000,
          };
        });
    });
  }

  function refreshTokens(stored) {
    if (!stored.refreshToken || !stored.provider) {
      return Promise.reject(new Error('No OIDC refresh token available'));
    }
    // Un seul refresh par page : promesse partagée avec esm-login-app.
    if (window.__egenOidcRefresh) return window.__egenOidcRefresh;
    var pending = requestTokens(stored.provider, {
      grant_type: 'refresh_token',
      refresh_token: stored.refreshToken,
    }).then(function (tokens) {
      var current = loadTokens();
      if (!current || current.refreshToken !== stored.refreshToken) {
        throw new Error('OIDC session ended during refresh');
      }
      var next = {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken || stored.refreshToken,
        idToken: tokens.idToken || stored.idToken,
        expiresAt: tokens.expiresAt,
        provider: stored.provider,
      };
      saveTokens(next);
      return next;
    });
    var release = function () {
      window.__egenOidcRefresh = null;
    };
    window.__egenOidcRefresh = pending;
    pending.then(release, release);
    return pending;
  }

  // Miroir de currentOidcSession() dans keycloak-auth.ts.
  function currentSession() {
    var tokens = loadTokens();
    if (!tokens) return Promise.resolve(LOGGED_OUT);
    if (tokens.expiresAt - EXPIRY_MARGIN_MS <= Date.now()) {
      return refreshTokens(tokens).then(
        function (fresh) {
          return sessionFromTokens(fresh);
        },
        function () {
          clearTokens();
          return LOGGED_OUT;
        },
      );
    }
    return Promise.resolve(sessionFromTokens(tokens));
  }

  function readJsonBody(input, init) {
    try {
      var raw = typeof (init && init.body) === 'string' ? init.body : null;
      var parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (e) {
      return null;
    }
  }

  function requestUrl(input) {
    return typeof input === 'string' ? input : input && input.url ? input.url : String(input);
  }

  function requestMethod(input, init) {
    return ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
  }

  function hasAuthorization(init) {
    var headers = init && init.headers;
    if (!headers) return false;
    if (typeof headers.has === 'function') return headers.has('Authorization');
    if (Array.isArray(headers)) {
      return headers.some(function (h) {
        return String(h[0]).toLowerCase() === 'authorization';
      });
    }
    return Object.keys(headers).some(function (k) {
      return k.toLowerCase() === 'authorization';
    });
  }

  function withBearer(init) {
    var tokens = loadTokens();
    if (!tokens || tokens.expiresAt - EXPIRY_MARGIN_MS <= Date.now()) return init;
    var next = Object.assign({}, init || {});
    var headers = {};
    var existing = next.headers;
    if (existing instanceof Headers) {
      existing.forEach(function (v, k) {
        headers[k] = v;
      });
    } else if (Array.isArray(existing)) {
      existing.forEach(function (h) {
        headers[h[0]] = h[1];
      });
    } else if (existing && typeof existing === 'object') {
      Object.assign(headers, existing);
    }
    headers['Authorization'] = 'Bearer ' + tokens.accessToken;
    next.headers = headers;
    return next;
  }

  var originalFetch = window.fetch.bind(window);

  window.fetch = function oidcBootstrapFetch(input, init) {
    var url = requestUrl(input);
    var method = requestMethod(input, init);

    if (url.indexOf(SESSION_PATH) !== -1) {
      if (method === 'DELETE') {
        clearTokens();
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      if (method === 'POST') {
        var body = readJsonBody(input, init);
        if (body && typeof body.locale === 'string' && body.locale) {
          try {
            window.localStorage.setItem(LOCALE_KEY, body.locale);
          } catch (e) {
            /* ignoré */
          }
        }
      }
      return currentSession().then(jsonResponse);
    }

    // POST /user/<uuid> { userProperties: { defaultLocale } } : c'est ce qu'envoie le modal de langue (case « langue
    // par défaut », cochée d'office). Sans backend, personne ne le retient : on le mémorise comme POST /session, sinon
    // la langue retombe sur celle du jeton au rechargement.
    var userUpdate = method === 'POST' ? /\/user\/([^/?#]+)\/?(?:[?#].*)?$/.exec(url) : null;
    if (userUpdate) {
      var update = readJsonBody(input, init);
      var properties = update && update.userProperties;
      if (properties && typeof properties.defaultLocale === 'string' && properties.defaultLocale) {
        try {
          window.localStorage.setItem(LOCALE_KEY, properties.defaultLocale);
        } catch (e) {
          /* ignoré */
        }
        return Promise.resolve(jsonResponse({ uuid: decodeURIComponent(userUpdate[1]), userProperties: properties }));
      }
    }

    // Bearer sur les appels API same-origin, tant que l'AuthorizationProvider
    // du module login n'est pas installé. Sans effet si Authorization déjà posé
    // (egenFetch via provider, appelant explicite, etc.). On saute les objets
    // Request : init.headers les remplacerait entièrement (spec fetch).
    var sameOrigin = false;
    try {
      sameOrigin = new URL(url, window.location.href).origin === window.location.origin;
    } catch (e) {
      /* URL invalide : on laisse passer telle quelle */
    }
    if (
      sameOrigin &&
      url.indexOf(API_PATH) !== -1 &&
      !(typeof Request !== 'undefined' && input instanceof Request) &&
      !hasAuthorization(init)
    ) {
      return originalFetch(input, withBearer(init));
    }

    return originalFetch(input, init);
  };
})();
