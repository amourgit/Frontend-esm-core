import type React from 'react';

// =============================================================================
//  Contrat d'une entrée du catalog UI Kit (vitrine)
//
//  Chaque entrée vit dans `src/ui-kit/catalog/<groupe>/<nom>/index.tsx` (groupe = section du
//  registry @egen/ui-kit ou type de démo, cf. kit/taxonomy.ts) et
//  exporte par défaut une entrée de ce type. Le registry (kit/registry.ts) les
//  découvre via l'index généré `catalog-index.generated.ts` : déposer le dossier
//  suffit à faire apparaître la fiche dans la vitrine, sans autre déclaration.
//
//  L'entrée ne contient QUE la vitrine : données de démo, actions, doc. Le
//  composant testé est importé depuis @egen/ui-kit (packages/ui-kit).
// =============================================================================

/** Documentation d'une prop (tableau « Props » de la carte). */
export interface UiKitPropDoc {
  name: string;
  type: string;
  description?: string;
  defaultValue?: string;
}

/** Variante nommée : un jeu de props prédéfini rendu à côté du rendu principal. */
export interface UiKitVariant {
  name: string;
  props?: Record<string, unknown>;
}

export interface UiKitComponentEntry {
  /** Identifiant unique — convention : le nom du dossier `<catégorie>/<nom>`. */
  name: string;
  /**
   * Groupe d'affichage = dossier parent `catalog/<groupe>/` — renseigné par le registry de la vitrine, jamais à la
   * main. Doit appartenir à la taxonomie (`kit/taxonomy.ts`) : section du registry @egen/ui-kit ou type de démo.
   */
  category?: string;
  /** Description courte affichée sous le titre de la carte. */
  description?: string;
  /** Le composant React rendu dans la vitrine. */
  component: React.ComponentType<Record<string, unknown>>;
  /** Props du rendu principal (et pré-remplissage de l'éditeur JSON). */
  defaultProps?: Record<string, unknown>;
  /** Variantes nommées pour comparer les configurations. */
  variants?: UiKitVariant[];
  /** Exemple d'utilisation en JSX — bloc « Utilisation » de la documentation. */
  usage?: string;
  /** Documentation des props — tableau « Props ». */
  propsDoc?: UiKitPropDoc[];
}
