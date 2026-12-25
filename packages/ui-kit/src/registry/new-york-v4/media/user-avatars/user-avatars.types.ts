export interface UserAvatarItem {
  id: string | number;
  name?: string;
  /** URL de la photo ; à défaut, initiales sur fond `--muted`. */
  image?: string;
  /** Entoure l'avatar d'un anneau d'alerte (`--destructive`), ex. action requise. */
  alert?: boolean;
  /** Couleur de l'anneau d'alerte (défaut : "destructive"). */
  alertTone?: 'destructive' | 'info';
}

export interface UserAvatarsProps {
  /** Liste des utilisateurs affichés en pile. */
  users: UserAvatarItem[];
  /** Taille des avatars en px (défaut : 56). */
  size?: number | string;
  /** Classes supplémentaires pour le conteneur. */
  className?: string;
  /** Nombre max d'avatars visibles avant la bulle +X (défaut : 7). */
  maxVisible?: number;
  /** Pourcentage de chevauchement entre avatars (défaut : 60). */
  overlap?: number;
  /** Facteur de zoom au survol (défaut : 1.2). */
  focusScale?: number;
  /** Affiche les avatars de droite à gauche (défaut : false). */
  isRightToLeft?: boolean;
  /** Chevauchement seul, sans décalage au survol (défaut : false). */
  isOverlapOnly?: boolean;
  /** Position de l'infobulle (défaut : "bottom"). */
  tooltipPlacement?: 'top' | 'bottom';
  /** Callback au clic sur un avatar (rend l'avatar activable au clavier). */
  onUserClick?: (user: UserAvatarItem) => void;
}
