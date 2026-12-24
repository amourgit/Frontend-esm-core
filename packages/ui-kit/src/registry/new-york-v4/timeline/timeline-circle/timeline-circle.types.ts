/** @category TimelineCircle */
import type React from 'react';

/** Couleur d'accent de la frise. `primary` suit le token du thème ; les autres sont des teintes nommées ; toute chaîne (ex. `'#6366f1'`) est acceptée. */
export type TimelineDialColor = 'primary' | 'indigo' | 'rose' | 'emerald' | 'blue' | 'violet' | 'zinc' | (string & {});

/** Entrée de la frise : une étape à dater sur la roue. */
export interface TimelineDialItem {
  id: string | number;
  title: string;
  /** Affiché sur la roue et au-dessus du titre, par exemple une date ou une année. */
  date: string;
  /** Petit libellé au-dessus du titre, par exemple `V1.0 RELEASED`. */
  eyebrow?: string;
  description?: string;
  icon?: React.ElementType;
}

/** Libellés accessibles du composant (i18n). */
export interface TimelineDialLabels {
  /** `aria-label` du groupe. Défaut : `'Timeline'`. */
  group?: string;
  /** `aria-label` du bouton précédent. Défaut : `'Previous'`. */
  previous?: string;
  /** `aria-label` du bouton suivant. Défaut : `'Next'`. */
  next?: string;
}

export interface TimelineDialBlockProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** Entrées affichées sur la roue — obligatoire : aucune donnée par défaut. */
  items: TimelineDialItem[];
  /** Couleur d'accent. Défaut : `'primary'`. */
  color?: TimelineDialColor;
  /** Entrée placée au focus au montage. Défaut : `0`. */
  defaultIndex?: number;
  /** Appelé quand l'entrée au focus change. */
  onIndexChange?: (index: number) => void;
  /** Fait tourner la roue et estompe le détail entre les entrées. Défaut : `true`. */
  animate?: boolean;
  /** Libellés accessibles (traduction). */
  labels?: TimelineDialLabels;
}
