'use client';

import type React from 'react';

// =============================================================================
//  GLASS FOLDER — types publics
//
//  Un dossier « objet » en verre dépoli : panneau arrière (œuvre générée ou
//  image), fichiers réels coincés dans la poche, façade vitrée qui s'ouvre en
//  éventail. Le tout est autosuffisant : React est le seul import.
// =============================================================================

/** Recettes d'œuvres prêtes à l'emploi pour le panneau arrière et les fichiers. */
export type ArtPreset = 'aurora' | 'ember' | 'dusk' | 'glacier' | 'verdant';

/** Recette d'œuvre personalisable : un champ de bruit domain-warpé teinté comme une surface liquide. */
export type ArtRecipe = {
  /** `marble` entrelace les couleurs ; `streak` les tire en pose longue. */
  style: 'marble' | 'streak';
  /** Deux couleurs ou plus, dans l'ordre où elles apparaissent dans le champ. */
  colors: string[];
  /** Taille des formes. Plus bas = plus grand et calme. */
  scale?: number;
  /** Intensité du pliage du champ sur lui-même. */
  warp?: number;
  /** Direction de l'écoulement, en radians. */
  angle?: number;
  /** Reflet spéculaire sur la surface liquide, 0–1. */
  gloss?: number;
  /** Veines sombres le long des plis, 0–1. */
  veins?: number;
};

/** Ce que le panneau arrière ou un fichier peut afficher : préréglage, recette, image ou rien. */
export type FolderArt = ArtPreset | ArtRecipe | 'none';

/** Un fichier (ou un sous-dossier côté consommateur) contenu dans le dossier. */
export type FolderFile = {
  name: string;
  /** Seconde ligne courte : une taille, une date, un type. */
  meta?: string;
  /** Fait du fichier une image : une œuvre générée… */
  art?: ArtPreset | ArtRecipe;
  /** …ou une image fournie. Sans l'un ni l'autre, le fichier est une feuille de papier. */
  image?: string;
  /** Rendu comme un lien quand le dossier est ouvert. */
  href?: string;
};

/** Un élément du menu `···`. */
export type FolderMenuItem = {
  label: string;
  onSelect?: () => void;
  /** Dessiné en rouge, pour celui qu'on veut être sûr de choisir. */
  danger?: boolean;
};

/**
 * Textes visibles du dossier. Chaque chaîne accepte les variables `{label}`,
 * `{count}`, `{n}`, `{unit}`, `{action}`, `{verb}` — remplacées au rendu.
 * Tous les champs sont optionnels : les défauts sont anglais.
 */
export interface GlassFolderLabels {
  /** Élément de menu et verbe d'ouverture, ex. "Open folder" / "Ouvrir le dossier". */
  openFolder?: string;
  /** Élément de menu et verbe de fermeture, ex. "Close folder" / "Fermer le dossier". */
  closeFolder?: string;
  /** Verbe nu pour l'aria du couvercle, ex. "Open" / "Ouvrir". */
  openVerb?: string;
  /** Verbe nu pour l'aria du couvercle, ex. "Close" / "Fermer". */
  closeVerb?: string;
  /** aria du bouton « + », ex. "Add a file to {label}". */
  addFile?: string;
  /** aria du bouton « ··· », ex. "More options for {label}". */
  moreOptions?: string;
  /** aria du menu, ex. "{label} options". */
  menuAria?: string;
  /** aria de la liste de fichiers, ex. "{label} contents". */
  contents?: string;
  /** Nom d'un fichier ajouté, ex. "Untitled {n}". */
  untitled?: string;
  /** Méta d'un fichier ajouté, ex. "Just now". */
  justNow?: string;
  /** Unité singulière du compteur, ex. "item" / "élément". */
  item?: string;
  /** Unité plurielle du compteur, ex. "items" / "éléments". */
  items?: string;
}

export type GlassFolderProps = {
  /** Nom affiché sur la façade vitrée. */
  label?: string;
  /** Seconde ligne. Par défaut : le nombre de fichiers, animé au ajout. */
  meta?: string;
  /** `light` = verre lait, `dark` = verre fumé. */
  tone?: 'light' | 'dark';
  /** Ce que le panneau arrière contient : préréglage, recette propre, ou `none` pour un fond dépoli uni. */
  art?: FolderArt;
  /** Une autre disposition de la même recette. */
  seed?: number;
  /** Votre propre image pour le panneau arrière, à la place de l'œuvre générée. */
  image?: string;
  /**
   * Contenu initial du dossier — lu une fois ; ensuite le dossier possède la
   * liste (ajouts via `onAdd`, diffusions via `onFilesChange`).
   */
  files?: FolderFile[];
  /** `add` dépose un fichier, `more` ouvre un menu, `none` masque la clé. */
  action?: 'add' | 'more' | 'none';
  /** Ce que `add` dépose dans le dossier. Ne rien retourner pour une feuille « Untitled ». */
  onAdd?: (files: FolderFile[]) => FolderFile | void;
  /** Appelé à chaque modification de la liste. */
  onFilesChange?: (files: FolderFile[]) => void;
  /** Items du menu `more`. Un item Ouvrir/Fermer est toujours en premier. */
  menu?: FolderMenuItem[];
  /** Position du libellé sur la façade. */
  labelPlacement?: 'bottom-left' | 'top-left' | 'top-right';
  /** Mode contrôlé de l'ouverture. */
  open?: boolean;
  /** État initial non contrôlé. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Appelé quand un fichier est choisi dossier ouvert. */
  onFileSelect?: (file: FolderFile, index: number) => void;
  /** Largeur en px. Tout le reste s'échelonne ; la hauteur vaut 0,96 × largeur. */
  width?: number;
  /** S'assemble à la première apparition à l'écran. */
  appear?: boolean;
  /** Délai avant cette entrée, en ms — pour échelonner une rangée de dossiers. */
  appearDelay?: number;
  /** Textes localisés (voir `GlassFolderLabels`). */
  labels?: GlassFolderLabels;
  className?: string;
  style?: React.CSSProperties;
};
