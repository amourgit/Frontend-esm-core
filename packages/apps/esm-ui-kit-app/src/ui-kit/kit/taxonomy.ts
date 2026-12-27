// =============================================================================
//  Taxonomie de la vitrine UI Kit — SOURCE UNIQUE de l'organisation affichée
//
//  La vitrine ne réinvente aucune catégorie : elle reflète l'organisation du
//  paquet @egen/ui-kit, en deux familles.
//
//  1. COMPOSANTS — les sections du registry partagé
//     `packages/ui-kit/src/registry/new-york-v4/<section>`, dans l'ordre des
//     couches de `packages/ui-kit/layers.json` (du plus bas niveau au plus haut :
//     primitives → composés → retours/superpositions → agent → espaces de travail).
//     `lib` et `hooks` sont du support (aucun rendu) : masqués.
//
//  2. DÉMOS — ce qui vit hors du paquet, dans `esm-ui-kit-app/src/demos` :
//     exemples d'usage, blocks (compositions de pages), charts. `internal` est
//     du support de démo : masqué.
//
//  Règle d'or : le dossier `catalog/<id>/<nom>` EST le groupe d'affichage
//  (`<id>` ∈ cette taxonomie). Pas de champ `group`, pas de fourre-tout.
//
//  Ajouter une section : la déclarer dans `layers.json` (paquet) ET ici — le test
//  `taxonomy.test.ts` échoue tant que les deux ne sont pas alignés. Ajouter un
//  composant : déposer `catalog/<section>/<nom>/index.tsx` (ou
//  `yarn workspace @egen/ui-kit add:component …`).
// =============================================================================

export type KitFamilyId = 'components' | 'demos';

export interface KitFamily {
  id: KitFamilyId;
  label: string;
  description: string;
}

export interface KitSection {
  /** Identifiant d'URL ET nom du dossier `catalog/<id>` — section du registry ou type de démo. */
  id: string;
  label: string;
  description: string;
  family: KitFamilyId;
  /** Support sans rendu (lib, hooks, internal) : jamais affiché. */
  hidden?: boolean;
}

export const KIT_FAMILIES: readonly KitFamily[] = [
  {
    id: 'components',
    label: 'Composants',
    description: 'Les sections du registry @egen/ui-kit, des primitives aux espaces de travail.',
  },
  {
    id: 'demos',
    label: 'Démos',
    description: "Exemples d'usage, blocks et charts — hors du paquet, dans l'app vitrine.",
  },
];

/** Ordre = couches de `layers.json` (les sections d'une même couche sont ordonnées par usage). */
export const KIT_SECTIONS: readonly KitSection[] = [
  // — Composants : couche 0 (support, masqué)
  { id: 'lib', label: 'Lib', description: 'Utilitaires internes.', family: 'components', hidden: true },
  { id: 'hooks', label: 'Hooks', description: 'Hooks React partagés.', family: 'components', hidden: true },
  // — Composants : couche 1
  {
    id: 'ui',
    label: 'Primitives',
    description: 'Briques de base accessibles (shadcn) : boutons, champs, cartes, dialogues, tableaux…',
    family: 'components',
  },
  { id: 'media', label: 'Médias', description: 'Carrousels, icônes et pictogrammes.', family: 'components' },
  // — Composants : couche 2
  {
    id: 'buttons',
    label: 'Boutons',
    description: 'Boutons spécialisés au-delà de la primitive.',
    family: 'components',
  },
  {
    id: 'data',
    label: 'Données',
    description: 'Tableaux, listes structurées et étiquettes de classification.',
    family: 'components',
  },
  {
    id: 'tableau',
    label: 'Tableaux',
    description: 'Listes de données interactives à prévisualisation image.',
    family: 'components',
  },
  {
    id: 'forms',
    label: 'Formulaires',
    description: 'Champs, sélections, dates, filtres et pagination.',
    family: 'components',
  },
  { id: 'grid', label: 'Grilles', description: 'Grilles de liens et de tuiles interactives.', family: 'components' },
  {
    id: 'layout',
    label: 'Mise en page',
    description: 'Conteneurs, cartes, en-têtes de page et sections de contenu.',
    family: 'components',
  },
  {
    id: 'background',
    label: 'Arrière-plans',
    description: 'Fonds animés et décoratifs (neige de Noël, dégradés…).',
    family: 'components',
  },
  { id: 'loading', label: 'Chargement', description: 'Écrans et indicateurs de chargement.', family: 'components' },
  {
    id: 'navigation',
    label: 'Navigation',
    description: 'En-têtes, menus, liens et barres de navigation.',
    family: 'components',
  },
  { id: 'sections', label: 'Sections', description: 'Système composable de sections de page.', family: 'components' },
  { id: 'timeline', label: 'Chronologies', description: 'Frises et parcours dans le temps.', family: 'components' },
  {
    id: 'stats',
    label: 'Statistiques',
    description: 'Visualisations de données et d’activité dans le temps.',
    family: 'components',
  },
  // — Composants : couche 3
  {
    id: 'feedback',
    label: 'Retours',
    description: 'Notifications, toasts, états vides et erreurs.',
    family: 'components',
  },
  { id: 'overlays', label: 'Superpositions', description: 'Dialogues et modales.', family: 'components' },
  // — Composants : couche 4
  {
    id: 'agent',
    label: 'Agent',
    description: 'Composants de l’agent : figure animée, états, humeurs et morphologies.',
    family: 'components',
  },
  // — Composants : couche 5
  {
    id: 'workspaces',
    label: 'Espaces de travail',
    description: 'Workbench : rails, zones et fenêtres d’outils.',
    family: 'components',
  },
  // — Démos
  { id: 'examples', label: 'Exemples', description: "Exemples d'usage, composant par composant.", family: 'demos' },
  {
    id: 'blocks',
    label: 'Blocks',
    description: 'Compositions de pages prêtes à l’emploi (connexion, inscription, sidebars).',
    family: 'demos',
  },
  {
    id: 'charts',
    label: 'Charts',
    description: 'Graphiques (aires, barres, lignes, camemberts, radars).',
    family: 'demos',
  },
  { id: 'internal', label: 'Interne', description: 'Support de démo.', family: 'demos', hidden: true },
];

export const findKitSection = (id: string): KitSection | undefined => KIT_SECTIONS.find((section) => section.id === id);
