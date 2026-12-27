/** @category ResourceCard */
import type React from 'react';

export type ResourceCardIconType = 'document' | 'podcast' | 'video';

export interface ResourceCardProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title' | 'onClick'> {
  /** Vignette posée en haut de la carte, sous le voile dépoli. */
  image: string;
  /** Texte alternatif de la vignette. Défaut : '' (décorative, le titre porte le sens). */
  imageAlt?: string;
  /** Libellé de catégorie au-dessus du titre (ex. 'WHITEPAPER'). */
  type?: React.ReactNode;
  /** Icône de la catégorie : une des trois icônes d'origine, ou un nœud libre de 18 px. Défaut : 'document'. */
  icon?: ResourceCardIconType | React.ReactElement;
  title: React.ReactNode;
  /** Révélée au survol ou au focus clavier. */
  description?: React.ReactNode;
  /** Libellé d'action souligné, suivi d'une flèche, révélé avec la description. */
  cta?: React.ReactNode;
  /** Destination : la carte entière devient un lien. */
  href?: string;
  /** Sans `href`, la carte entière devient un bouton. */
  onClick?: () => void;
  /** Nom accessible du lien ou bouton qui couvre la carte. */
  actionLabel: string;
  /** Repères permanents, en haut à gauche (statut, distinction…). */
  badges?: React.ReactNode;
  /** Actions secondaires, en haut à droite, visibles au survol, au focus et sur écran tactile. */
  actions?: React.ReactNode;
}
