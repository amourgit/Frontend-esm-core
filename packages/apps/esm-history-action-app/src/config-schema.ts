import { Type, validators } from '@egen-civitas/esm-framework';

// =============================================================================
//  ESM HISTORY-ACTION APP — Schéma de configuration runtime
//  Toutes les valeurs sont surchargeables via le système de config EGEN.
// =============================================================================

export const configSchema = {
  pageSize: {
    _type: Type.Number,
    _default: 50,
    _description: 'Nombre maximum d’actions affichées dans la timeline.',
    _validators: [validators.inRange(10, 500)],
  },
};
