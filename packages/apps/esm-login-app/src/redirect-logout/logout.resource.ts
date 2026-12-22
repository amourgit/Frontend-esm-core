import { mutate } from 'swr';
import { clearCurrentUser, egenFetch, refetchCurrentUser, restBaseUrl } from '@egen-civitas/esm-framework';
import { oidcLogout } from '../oidc/keycloak-auth';

export async function performLogout() {
  await egenFetch(`${restBaseUrl}/session`, {
    method: 'DELETE',
  });

  // clear the SWR cache on logout, do not revalidate
  // taken from the SWR docs
  mutate(() => true, undefined, { revalidate: false });

  clearCurrentUser();
  try {
    await refetchCurrentUser();
  } catch (_) {
    // do nothing, silence the user-visible error
  }
}

/**
 * Logout OIDC (provider.type === 'oidc') : pas de backend /session à fermer —
 * on efface les jetons et on repasse la session en non authentifié.
 */
export async function performOidcLogout(): Promise<boolean> {
  const redirecting = oidcLogout();

  // clear the SWR cache on logout, do not revalidate
  mutate(() => true, undefined, { revalidate: false });
  return redirecting;
}
