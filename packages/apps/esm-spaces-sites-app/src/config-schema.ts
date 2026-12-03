import { Type } from '@egen-civitas/esm-framework';
import { DEFAULT_SITE_LIST_ROUTE, DEFAULT_SITE_ROUTE, type SiteConfig, type SpaceConfig } from './kernel/model';

// =============================================================================
//  ESM SPACES & SITES APP — Configuration runtime (structure du contexte)
//
//  Ce que l'organisation qui déploie la solution renseigne : ses Espaces (audiences) et ses sites (regroupements
//  fonctionnels en arbre). Les apps peuvent aussi déclarer leurs propres sites (extensions du slot
//  `sites-registry-slot`, voir README) : les deux sources s'ajoutent.
//
//  AUCUNE valeur métier par défaut : par défaut il n'y a ni Espace ni site, et le système doit fonctionner ainsi.
//  Les exemples de structure vivent dans des gabarits optionnels (`config/presets/`), jamais ici.
//
//  Ce schéma ne porte que la STRUCTURE (catégorie B du dossier de conception). Les réglages de DÉPLOIEMENT
//  (interrupteur maître, verrou, persistance…) viennent de `EGEN_CTX_*` (voir `kernel/deployment.ts`) et ne peuvent
//  pas être contredits ici.
// =============================================================================

export const configSchema = {
  schemaVersion: {
    _type: Type.Number,
    _default: 1,
    _description: 'Version du FORMAT de cette configuration (migrations). Ne la modifiez pas à la main sans raison.',
  },
  spaces: {
    _type: Type.Array,
    _elements: {
      id: {
        _type: Type.String,
        _description:
          "Identifiant stable de l'Espace (slug : a-z, 0-9, « - » ou « _ »). Référencé par les contributions des apps ; ne le changez pas après coup.",
      },
      name: { _type: Type.String, _default: '', _description: "Nom affiché de l'Espace." },
      nameKey: {
        _type: Type.String,
        _default: '',
        _description: 'Clé de traduction du nom (facultatif ; prime sur `name` quand elle est résolue).',
      },
      subtitle: { _type: Type.String, _default: '', _description: "Précision affichée avec l'Espace (facultatif)." },
      icon: {
        _type: Type.String,
        _default: '',
        _description: "Nom d'icône (liste blanche de la navigation ; facultatif).",
      },
      order: { _type: Type.Number, _default: 0, _description: "Ordre d'affichage ; à égalité, l'ordre de la liste." },
      enabled: {
        _type: Type.Boolean,
        _default: true,
        _description: "Faux : l'Espace est désactivé sans être supprimé (il n'est plus proposé).",
      },
      privileges: {
        _type: Type.Array,
        _elements: { _type: Type.String },
        _default: [],
        _description:
          "Privilèges requis pour VOIR l'Espace (affichage seulement : le masquage n'est pas une sécurité, les droits réels sont appliqués par le serveur).",
      },
    },
    _default: [],
    _description:
      "Les Espaces que l'organisation ajoute à l'Espace par défaut du système. Liste ouverte, vide par défaut : ajoutez, retirez ou renommez librement.",
  },
  defaultSpaceId: {
    _type: Type.String,
    _default: '',
    _description:
      "Espace par défaut : y sont rattachées les contributions des apps qui ne déclarent pas d'Espace, et il est actif quand rien d'autre ne le détermine (URL, mémoire). Vide : l'Espace par défaut du système (ou celui désigné par EGEN_CTX_DEFAULT_SPACE) ; inconnu ou désactivé : le premier Espace activé.",
  },
  defaultSiteId: {
    _type: Type.String,
    _default: '',
    _description:
      "Site par défaut (mode complet) : y sont rattachées les contributions qui ne déclarent pas de site, et il est actif tant qu'aucun autre site n'est choisi. Vide : le Site par défaut du système ; inconnu ou désactivé : le premier site activé.",
  },
  sites: {
    items: {
      _type: Type.Array,
      _elements: {
        id: { _type: Type.String, _description: 'Identifiant stable du site (slug : a-z, 0-9, « - » ou « _ »).' },
        parentId: {
          _type: Type.String,
          _default: '',
          _description: 'Identifiant du site parent ; vide : site racine. La profondeur est illimitée.',
        },
        spaces: {
          _type: Type.Array,
          _elements: { _type: Type.String },
          _default: ['*'],
          _description:
            'Espaces auxquels le site appartient ; « * » : tous les Espaces. Les enfants héritent de leur parent.',
        },
        name: { _type: Type.String, _default: '', _description: 'Nom affiché du site.' },
        nameKey: {
          _type: Type.String,
          _default: '',
          _description: 'Clé de traduction du nom (facultatif ; prime sur `name` quand elle est résolue).',
        },
        shortName: { _type: Type.String, _default: '', _description: 'Sigle ou nom court (facultatif).' },
        category: {
          _type: Type.String,
          _default: '',
          _description: 'Catégorie : regroupe les sites d’un même parent dans la liste (facultatif).',
        },
        description: { _type: Type.String, _default: '', _description: 'Description (facultatif).' },
        icon: {
          _type: Type.String,
          _default: '',
          _description: "Nom d'icône (liste blanche de la navigation ; facultatif).",
        },
        order: {
          _type: Type.Number,
          _default: 0,
          _description: 'Ordre parmi les sites du même parent ; à égalité, par nom.',
        },
        enabled: {
          _type: Type.Boolean,
          _default: true,
          _description: 'Faux : le site est désactivé sans être supprimé (il n’est plus proposé).',
        },
      },
      _default: [],
      _description:
        "Sites déclarés par le déploiement, À PLAT (chacun référence son parent par `parentId`). S'ajoutent à ceux que les apps déclarent ; en cas d'identifiant identique, la configuration gagne.",
    },
    route: {
      _type: Type.String,
      _default: DEFAULT_SITE_ROUTE,
      _description:
        "Destination quand on choisit un site ({siteId} est remplacé par son identifiant ; accepte ${egenSpaBase}). Sert aussi à reconnaître le site actif depuis l'URL. Vide : le choix ne navigue pas.",
    },
    listRoute: {
      _type: Type.String,
      _default: DEFAULT_SITE_LIST_ROUTE,
      _description:
        'Destination quand on revient à « tous les sites » depuis le premier niveau. Vide : pas de navigation.',
    },
  },
  selectors: {
    showSpaces: { _type: Type.Boolean, _default: true, _description: "Affiche le sélecteur d'Espace dans la TopBar." },
    showSites: {
      _type: Type.Boolean,
      _default: true,
      _description: 'Affiche la cascade de sélecteurs de sites dans la TopBar.',
    },
  },
  administration: {
    spaceId: {
      _type: Type.String,
      _default: '',
      _description:
        "Espace dans lequel l'entrée d'administration du contexte est proposée ; vide : proposée dans tous les Espaces (aux personnes habilitées).",
    },
  },
};

/** Élément tel que `getConfig` le renvoie : le framework a déjà appliqué les défauts du schéma ci-dessus. */
export type ConfigSpace = Omit<SpaceConfig, 'extra'>;
export type ConfigSite = Omit<SiteConfig, 'extra' | 'parentId'> & { parentId: string };

export interface ConfigSchema {
  schemaVersion: number;
  spaces: ConfigSpace[];
  defaultSpaceId: string;
  defaultSiteId: string;
  sites: { items: ConfigSite[]; route: string; listRoute: string };
  selectors: { showSpaces: boolean; showSites: boolean };
  administration: { spaceId: string };
}
