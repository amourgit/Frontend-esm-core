import { Type } from '@egen-civitas/esm-framework';

// Deux configurations distinctes (docs/dimensions du framework, §3) :
//  - métier : `templates`, `instances`, `assignments`, `defaults` (validées par le moteur, jamais bloquantes) ;
//  - système : `system`, le comportement du moteur, entièrement surchargeable par le déploiement.
export const configSchema = {
  templates: {
    _type: Type.Array,
    _default: [],
    _description:
      'Templates de dimensions : { id, name, parent?, access?, versions: [{ version, status, spec: { behavior: "flat" | "tree", limits?, requireParent?, fields?, policy?, display? } }] }.',
  },
  instances: {
    _type: Type.Array,
    _default: [],
    _description: 'Instances : { id, templateId, version, name, parentId?, alsoIn?, values?, order?, enabled? }.',
  },
  assignments: {
    _type: Type.Array,
    _default: [],
    _description:
      'Affectations : { contribution: "module/nom", dimensions: [idInstance], scope?: "self" | "subtree" }.',
  },
  defaults: {
    _type: Type.Object,
    _default: {},
    _description: 'Instance par défaut de chaque template : { idTemplate: idInstance }.',
  },
  system: {
    defaultName: {
      _type: Type.String,
      _default: 'Général',
      _description: "Nom de la dimension système, utilisée tant que l'organisation n'a rien défini.",
    },
    undeclared: {
      _type: Type.String,
      _default: 'default',
      _description: 'Contribution sans `meta.dimensions` : "default" (contexte par défaut) ou "everywhere".',
    },
    defaultScope: {
      _type: Type.String,
      _default: 'subtree',
      _description: 'Portée d’une déclaration : "subtree" (descendants inclus) ou "self".',
    },
    urlSync: { _type: Type.Boolean, _default: true, _description: 'Refléter le contexte actif dans l’adresse.' },
    remember: { _type: Type.Boolean, _default: true, _description: 'Mémoriser le contexte entre deux visites.' },
    locked: { _type: Type.Boolean, _default: false, _description: 'Interdit toute écriture d’administration.' },
    persistence: {
      _type: Type.String,
      _default: 'browser',
      _description: 'Conservation des changements d’administration : "browser" ou "memory" (perdus au rechargement).',
    },
    adminPrivilege: {
      _type: Type.String,
      _default: 'dimensions.admin',
      _description: 'Privilège exigé pour écrire, quand le template ne précise pas ses propres droits.',
    },
    showSelectors: { _type: Type.Boolean, _default: true, _description: 'Afficher les sélecteurs.' },
    verifyUrl: {
      _type: Type.String,
      _default: '',
      _description:
        'API qui autorise la dimension courante (`?scope=…`) ; tout statut d’erreur bloque. Vide : contrôle navigateur seul.',
    },
  },
};

export interface DimensionsConfig {
  templates: unknown[];
  instances: unknown[];
  assignments: unknown[];
  defaults: Record<string, string>;
  system: {
    defaultName: string;
    undeclared: string;
    defaultScope: string;
    urlSync: boolean;
    remember: boolean;
    locked: boolean;
    persistence: string;
    adminPrivilege: string;
    showSelectors: boolean;
    verifyUrl: string;
  };
}
