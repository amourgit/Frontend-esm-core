import React from 'react';
import { useConfig } from '@egen-civitas/esm-framework';
import { logoDefaultIcon } from '../default-logo';
// Feuille globale (.tw.css = non hashée) : floute le fond de l'overlay de
// chargement du shell avec une transition propre à la fermeture.
import './loading-screen.tw.css';
import type { ConfigSchema } from '../config-schema';

// Le moteur WebGL du logo glass (~1 Mo) est chargé à la demande : l'entrée de l'app reste
// légère pour monter vite, et le chunk moteur est préchargé (`webpackPrefetch`) dès que
// l'entrée est fetchée — il est donc souvent déjà en cache au moment du montage du parcel.
const LoadingGlassLogo = React.lazy(() =>
  import(/* webpackPrefetch: true */ '@egen-civitas/ui-kit/components/loading/loading-glass-logo').then((m) => ({
    default: m.LoadingGlassLogo,
  })),
);

export interface LoadingScreenProps {
  /**
   * État transmis par le shell via le slot `loading-screen-slot` :
   * `boot` = splash de démarrage, `page` = transition de page / contenu en chargement.
   */
  source?: 'boot' | 'page';
}

/**
 * Écran de chargement EGEN (logo glass) : extension du slot `loading-screen-slot` du shell,
 * déclarée dans `routes.json`. Le shell l'affiche au boot puis à chaque transition tant qu'une
 * app n'a pas pris le relais.
 *
 * Tout est configurable à chaud (`useConfig`) : `loading.size` et `loading.loop`. Le centrage et
 * le fond sont assurés par l'overlay `.egen-loader-overlay` du shell — le composant ne rend que
 * le logo, sans aucun fond propre.
 *
 * Pendant que le chunk du moteur glass arrive, la mascotte statique s'affiche (Suspense) :
 * l'écran de chargement est donc visible dès le montage du parcel, sans attendre WebGL.
 */
const LoadingScreen: React.FC<LoadingScreenProps> = ({ source }) => {
  const { loading } = useConfig<ConfigSchema>();

  return (
    <div
      data-testid="loading-screen"
      data-loading-source={source}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: loading.size,
        height: loading.size,
      }}
    >
      <React.Suspense
        fallback={
          <img
            alt=""
            aria-hidden="true"
            src={logoDefaultIcon}
            style={{ width: '55%', height: '55%', objectFit: 'contain' }}
          />
        }
      >
        <LoadingGlassLogo
          logo={logoDefaultIcon}
          label="EGEN"
          loop={loading.loop}
          className="cursor-wait"
          style={{ width: '100%', height: '100%' }}
        />
      </React.Suspense>
    </div>
  );
};

export default LoadingScreen;
