import { type ConfigSchema } from '../src/config-schema';

export const mockConfig: ConfigSchema = {
  announcements: [],
  background: {
    image: '',
    color: '',
  },
  provider: {
    type: 'basic',
    changePasswordUrl: '',
    clientId: '',
    flow: 'password',
    loginUrl: '',
    scope: 'openid profile email',
    sessionCheckIntervalMs: 60000,
    postLogoutRedirectUri: '',
    tokenUrl: '',
  },
  logo: {
    src: null,
    alt: 'Logo',
  },
  links: {
    loginSuccess: '${egenSpaBase}/home',
  },
  carousel: {
    intervalMs: 5500,
    slides: [],
  },
  showPasswordOnSeparateScreen: true,
};
