import { resetDeploymentCache } from '../kernel/deployment';

/**
 * Pose le mode du système de contexte pour un test, comme le ferait le pont `.env` (`window.egenCtxMode`).
 * Sans appel, le système est éteint (défaut de déploiement) : les composants de contexte ne rendent rien.
 */
export function setContextMode(mode: 'off' | 'spaces' | 'full', extra: Record<string, string> = {}): void {
  clearContextMode();
  // Les noms par défaut sont OBLIGATOIRES dès que le système est actif (sinon le démarrage est refusé) : valeurs de test neutres.
  Object.assign(window, {
    egenCtxMode: mode,
    egenCtxDefaultSpaceName: 'Default space',
    egenCtxDefaultSiteName: 'Default site',
    ...extra,
  });
  resetDeploymentCache();
}

/** Retire toute variable `egenCtx*` de `window` et vide le cache de lecture. */
export function clearContextMode(): void {
  for (const key of Object.keys(window)) {
    if (key.startsWith('egenCtx')) delete (window as unknown as Record<string, unknown>)[key];
  }
  resetDeploymentCache();
}
