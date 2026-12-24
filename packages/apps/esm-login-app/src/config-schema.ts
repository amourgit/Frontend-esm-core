import { validators, Type, validator } from '@egen-civitas/esm-framework';

export const configSchema = {
  provider: {
    type: {
      _type: Type.String,
      _default: 'basic',
      _description:
        "Selects the login mechanism to use. Choices are 'basic', 'oauth2', 'custom' and 'oidc'. On log out, the user is redirected to the login Url in 'custom' mode, but NOT in 'oauth2' mode. " +
        "For 'custom' and 'oauth2', you'll also need to set the 'loginUrl' property. " +
        "'oidc' keeps the SPA login form and calls the OIDC provider token endpoint directly (Resource Owner Password Credentials) — set 'tokenUrl' and 'clientId'.",
      _validators: [validators.oneOf(['basic', 'custom', 'oauth2', 'oidc'])],
    },
    tokenUrl: {
      _type: Type.String,
      _default: '',
      _description:
        "OIDC token endpoint (e.g. 'https://auth.example.org/realms/myrealm/protocol/openid-connect/token'). Only used when provider.type is 'oidc'.",
    },
    clientId: {
      _type: Type.String,
      _default: '',
      _description: "OIDC public client id registered at the provider. Only used when provider.type is 'oidc'.",
    },
    flow: {
      _type: Type.String,
      _default: 'password',
      _description:
        "OIDC only: 'password' keeps the ROPC grant on the login form; 'redirect' uses the authorization code flow with PKCE — the user is sent to the provider login page and back on a callback route.",
      _validators: [validators.oneOf(['password', 'redirect'])],
    },
    scope: {
      _type: Type.String,
      _default: 'openid profile email',
      _description: "Scopes requested during the OIDC password grant. Only used when provider.type is 'oidc'.",
    },
    sessionCheckIntervalMs: {
      _type: Type.Number,
      _default: 60000,
      _validators: [validators.inRange(0, 3_600_000)],
      _description:
        'OIDC only: interval (ms) between session revalidation probes. The watchdog exercises the refresh-token grant — the only call the provider validates server-side — so a revoked session is detected even while the access token is still valid. `0` disables the probe; default 60000. Bound the remaining window by also keeping the realm access-token lifespan short.',
    },
    postLogoutRedirectUri: {
      _type: Type.String,
      _default: '',
      _description:
        "OIDC only: URL the provider redirects to after ending the SSO session (RP-Initiated Logout). Must be registered in the client's 'Valid post logout redirect URIs'. Empty = derived from the current origin + SPA base + '/login'.",
    },
    changePasswordUrl: {
      _type: Type.String,
      _default: '',
      _description:
        'When the identity provider owns passwords: URL opened instead of the built-in change-password form. Empty keeps the form.',
    },
    loginUrl: {
      _type: Type.String,
      _default: '${egenSpaBase}/login',
      _description: "The URL to use to login. This is only used if the login type is 'oauth2' or 'custom'.",
      _validators: [validators.isUrl],
    },
  },
  _validators: [
    validator(
      (provider: { type: string; loginUrl: string }) => {
        if (provider.type === 'custom' || provider.type === 'oauth2') {
          return provider.loginUrl !== '${egenSpaBase}/login';
        }
        return true;
      },
      (provider: { type: string }) =>
        `Provider type '${provider.type}' requires an explicit loginUrl that is not the default SPA login route.`,
    ),
    validator(
      (provider: { type: string; tokenUrl: string; clientId: string }) => {
        if (provider.type === 'oidc') {
          return provider.tokenUrl !== '' && provider.clientId !== '';
        }
        return true;
      },
      (provider: { type: string }) => `Provider type '${provider.type}' requires 'tokenUrl' and 'clientId' to be set.`,
    ),
  ],
  links: {
    loginSuccess: {
      _type: Type.String,
      _default: '${egenSpaBase}/',
      _description: 'The URL to redirect the user to after a successful login.',
      _validators: [validators.isUrl],
    },
  },
  logo: {
    src: {
      _type: Type.String,
      _default: '',
      _description: 'The path or URL to the logo image. If set to an empty string, the default EGEN logo will be used.',
      _validators: [validators.isUrl],
    },
    alt: {
      _type: Type.String,
      _default: 'Logo',
      _description: 'The alternative text for the logo image, displayed when the image cannot be loaded or on hover.',
    },
  },
  showPasswordOnSeparateScreen: {
    _type: Type.Boolean,
    _default: true,
    _description:
      'Whether to show the password field on a separate screen. If false, the password field will be shown on the same screen.',
  },
  background: {
    _type: Type.Object,
    _description:
      'Customizes the login page background. Either a background image URL or a CSS color may be set. ' +
      'If both are set, the image is used.',
    image: {
      _type: Type.String,
      _default: '',
      _description: 'URL to a background image. Relative paths are interpolated via ${egenBase} / ${egenSpaBase}.',
      _validators: [validators.isUrl],
    },
    color: {
      _type: Type.String,
      _default: '',
      _description: 'CSS color value (e.g. "#0066cc" or "rgb(0,102,204)"). Used when no image is set.',
    },
  },

  carousel: {
    intervalMs: {
      _type: Type.Number,
      _default: 5500,
      _description: '[Déprécié] Sans effet : le carrousel a été retiré du nouveau design de connexion.',
    },
    slides: {
      _type: Type.Array,
      _default: [],
      _description:
        '[Déprécié] Sans effet : le carrousel a été retiré du nouveau design de connexion. ' +
        'Clé conservée pour ne pas invalider les configurations existantes.',
      _elements: {
        _type: Type.Object,
        accent: {
          _type: Type.String,
          _default: '',
          _description: 'Petit label coloré affiché au-dessus du titre (optionnel).',
        },
        headline: {
          _type: Type.String,
          _required: true,
          _description: 'Titre principal du slide.',
        },
        body: {
          _type: Type.String,
          _required: true,
          _description: 'Texte descriptif du slide.',
        },
      },
    },
  },
  announcements: {
    _type: Type.Array,
    _description:
      'Message banners displayed above the login form, e.g. for planned downtime notices. ' +
      'Each entry renders as a Carbon InlineNotification. `title` and `text` may be either ' +
      'literal strings or translation keys.',
    _elements: {
      _type: Type.Object,
      title: {
        _type: Type.String,
        _default: '',
        _description: 'Optional title shown at the top of the banner. May be a translation key.',
      },
      text: {
        _type: Type.String,
        _required: true,
        _description: 'Banner body text. May be a translation key.',
      },
      kind: {
        _type: Type.String,
        _default: 'info',
        _description: 'The visual style of the banner. One of: info, warning, error, success.',
        _validators: [validators.oneOf(['info', 'warning', 'error', 'success'])],
      },
    },
    _default: [],
  },
};

export interface ConfigSchema {
  carousel: {
    intervalMs: number;
    slides: Array<{
      accent?: string;
      headline: string;
      body: string;
    }>;
  };
  announcements: Array<{
    title: string;
    text: string;
    kind: 'info' | 'warning' | 'error' | 'success';
  }>;
  background: {
    image: string;
    color: string;
  };
  links: {
    loginSuccess: string;
  };
  logo: {
    alt: string;
    src: string;
  };
  provider: {
    changePasswordUrl: string;
    clientId: string;
    flow: 'password' | 'redirect';
    loginUrl: string;
    postLogoutRedirectUri: string;
    scope: string;
    sessionCheckIntervalMs: number;
    tokenUrl: string;
    type: 'basic' | 'oauth2' | 'custom' | 'oidc';
  };
  showPasswordOnSeparateScreen: boolean;
}
