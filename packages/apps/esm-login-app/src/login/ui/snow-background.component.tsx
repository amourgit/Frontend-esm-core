import React from 'react';
import { SnowCappedLogo, SnowScrim } from '@egen/ui-kit/components/background/noel-logo';
import { noelBackdropSrc } from '../../brand';

/**
 * Fond de Noël de la page de connexion : neige animée et image d'environnement
 * (`noelBackdropSrc`, source unique `esm-branding-app`), SANS logo — la page a
 * déjà sa propre identité via `LoginLogo`. `interactive={false}` : la page n'est
 * pas en `pointer-events: none`, le bouton « secouer » du logo pourrait sinon
 * recouvrir le formulaire.
 */
export const SnowBackground: React.FC = () => (
  <div className="absolute inset-0">
    <SnowCappedLogo
      alt="Arrière-plan de Noël"
      groundSrc={noelBackdropSrc}
      interactive={false}
      overlay={<SnowScrim />}
    />
  </div>
);
