// =============================================================================
//  ESM RH APP — Schéma de configuration runtime
//
//  `dataSource: 'demo'` (défaut) : référentiel figé + données de démonstration
//  locales, clairement non protégées. `dataSource: 'http'` est réservé au futur
//  branchement backend et échoue explicitement tant que les services ne sont pas
//  exposés.
// =============================================================================

export interface RhConfig {
  dataSource?: 'demo' | 'http';
  defaultRole?: 'employee' | 'manager' | 'hr-manager' | 'hr-responsible' | 'recruiter' | 'trainer' | 'auditor';
  demo?: {
    persist?: boolean;
    latencyMs?: number;
  };
}

export const configSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    dataSource: { type: 'string', enum: ['demo', 'http'], default: 'demo' },
    defaultRole: {
      type: 'string',
      enum: ['employee', 'manager', 'hr-manager', 'hr-responsible', 'recruiter', 'trainer', 'auditor'],
      default: 'employee',
    },
    demo: {
      type: 'object',
      additionalProperties: false,
      properties: {
        persist: { type: 'boolean', default: true },
        latencyMs: { type: 'number', minimum: 0, default: 120 },
      },
    },
  },
};

export type ConfigSchema = RhConfig;
