import { Type, validators } from '@egen-civitas/esm-framework';

// =============================================================================
//  ESM UI KIT APP — Schéma de configuration runtime
//
//  Vitrine des composants réutilisables : primitives @egen-civitas/esm-styleguide
//  et composants applicatifs du UI kit du client (voir ui-kit/). Les valeurs sont
//  surchargables via le système de config EGEN.
// =============================================================================

export const configSchema = {
  pageTitle: {
    _type: Type.String,
    _default: 'UI Kit',
    _description: "Titre affiché en haut de la page 'ui-kit' (vitrine des composants).",
  },
  staggeredMenu: {
    position: {
      _type: Type.String,
      _default: 'right',
      _description: "Côté depuis lequel la démo StaggeredMenuPanel de la vitrine ('ui-kit') glisse.",
      _validators: [validators.oneOf(['left', 'right'])],
    },
  },
};

export interface ConfigSchema {
  pageTitle: string;
  staggeredMenu: {
    position: 'left' | 'right';
  };
}
