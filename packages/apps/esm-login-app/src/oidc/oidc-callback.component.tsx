import React, { useEffect, useRef, useState } from 'react';
import { navigate, useConfig, useSession } from '@egen-civitas/esm-framework';
import { useTranslation } from 'react-i18next';
import { type ConfigSchema } from '../config-schema';
import { completeOidcRedirect, SILENT_CALLBACK_SOURCE } from './keycloak-auth';

/**
 * Route /login/callback du flow OIDC redirect (provider.flow === 'redirect').
 *
 * Deux contextes :
 * - navigation pleine page (retour du fournisseur après login) : on échange
 *   le code contre des jetons puis on entre dans le SPA ;
 * - iframe cachée de la tentative silencieuse (prompt=none) : on se contente
 *   de relayer code/state au parent par postMessage — le parent détient la
 *   transaction PKCE et fait l'échange.
 */
const OidcCallback: React.FC = () => {
  const { provider, links } = useConfig<ConfigSchema>();
  const { authenticated } = useSession();
  const { t } = useTranslation();
  const [error, setError] = useState('');
  const startedRef = useRef(false);

  const inIframe = typeof window !== 'undefined' && window.self !== window.top;

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const params = new URLSearchParams(window.location.search);
    const payload = {
      source: SILENT_CALLBACK_SOURCE,
      state: params.get('state') ?? undefined,
      code: params.get('code') ?? undefined,
      error: params.get('error') ?? params.get('error_description') ?? undefined,
    };

    if (inIframe) {
      window.parent.postMessage(payload, window.location.origin);
      return;
    }

    if (provider?.type !== 'oidc' || provider.flow !== 'redirect') {
      navigate({ to: '/login' });
      return;
    }

    completeOidcRedirect(provider).catch((err: unknown) => {
      setError(err instanceof Error ? err.message : 'OIDC callback failed');
    });
  }, [inIframe, provider]);

  useEffect(() => {
    if (!authenticated || error) return;
    const to = links?.loginSuccess || '${egenSpaBase}/';
    navigate({ to });
  }, [authenticated, error, links]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
      {error ? (
        <div className="flex flex-col items-center gap-3">
          <p>{t('oidcCallbackError', { defaultValue: 'Sign-in failed' })}</p>
          <button type="button" className="underline" onClick={() => navigate({ to: '/login' })}>
            {t('backToLogin', { defaultValue: 'Back to login' })}
          </button>
        </div>
      ) : (
        <p>{t('oidcCallbackPending', { defaultValue: 'Signing you in…' })}</p>
      )}
    </div>
  );
};

export default OidcCallback;
