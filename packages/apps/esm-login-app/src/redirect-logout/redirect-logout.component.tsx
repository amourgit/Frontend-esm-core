import { useEffect } from 'react';
import { navigate, setUserLanguage, useConfig, useConnectivity, useSession } from '@egen-civitas/esm-framework';
import { clearHistory } from '@egen-civitas/esm-framework/src/internal';
import { type ConfigSchema } from '../config-schema';
import { performLogout, performOidcLogout } from './logout.resource';

const RedirectLogout: React.FC = () => {
  const config = useConfig<ConfigSchema>();
  const isLoginEnabled = useConnectivity();
  const session = useSession();

  useEffect(() => {
    clearHistory();
    if (!session.authenticated || !isLoginEnabled) {
      if (config.provider.type === 'custom') {
        navigate({ to: config.provider.loginUrl });
      } else if (config.provider.type === 'oauth2') {
        // do nothing, do not redirect
      } else {
        navigate({ to: '${egenSpaBase}/login' });
      }
    } else {
      const logout = config.provider.type === 'oidc' ? performOidcLogout : performLogout;
      logout()
        .then((redirecting) => {
          // Déjà en route vers end_session : toute navigation ici courserait la redirection.
          if (redirecting === true) return;

          const defaultLanguage = document.documentElement.getAttribute('data-default-lang');

          setUserLanguage({
            locale: defaultLanguage,
            authenticated: false,
            sessionId: '',
          });

          if (config.provider.type === 'custom') {
            navigate({ to: config.provider.loginUrl });
          } else if (config.provider.type === 'oauth2') {
            // do nothing, do not redirect
          } else {
            navigate({ to: '${egenSpaBase}/login' });
          }
        })
        .catch((error) => {
          console.error('Logout failed:', error);
        });
    }
  }, [config, isLoginEnabled, session]);

  return null;
};

export default RedirectLogout;
