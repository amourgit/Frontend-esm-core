/** @category InteractiveCard */
import type React from 'react';

export interface InteractiveCardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onNavigate' | 'children'> {
  /**
   * Visuel libre (avatar, icône, vignette…) placé à côté du contenu —
   * n'importe quel ReactNode, aucune forme n'est imposée.
   */
  media?: React.ReactNode;
  /**
   * Position du visuel par rapport au contenu : 'start' = à gauche du
   * contenu, 'end' = à droite. Défaut : 'start'.
   */
  mediaPosition?: 'start' | 'end';
  /**
   * Alignement vertical entre le visuel et le contenu. Défaut : 'start'
   * (flex-start — les deux sont alignés en haut, propre pour les fiches
   * profil dont le contenu est plus haut que l'avatar).
   */
  align?: 'start' | 'center' | 'end' | 'stretch';
  /**
   * Couleur de la bordure supérieure — la seule bordure de la carte
   * (fond transparent, radius conservé). Sémantique d'état :
   * 'default' = neutre, 'success' = propre, 'info' = information,
   * 'warning' = attention, 'danger' = erreur. Défaut : 'default'.
   */
  tone?: 'default' | 'success' | 'info' | 'warning' | 'danger';
  /** Contenu libre de la carte — n'importe quel composant React. */
  children?: React.ReactNode;
  /**
   * Cible de navigation au CLIC GAUCHE — rend une ancre native vers la route.
   * Pour une navigation SPA sans rechargement, préférer `onNavigate`.
   */
  href?: string;
  /**
   * Navigation SPA au clic gauche (remplace la navigation native quand les
   * deux sont fournis). La carte se comporte alors comme un bouton :
   * Entrée/Espace déclenchent aussi `onNavigate`.
   */
  onNavigate?: () => void;
  /**
   * Contenu du menu contextuel, affiché au CLIC DROIT quand fourni. Le
   * consommateur passe ici son propre composant de menu avec tout son
   * contenu ; la visibilité est contrôlée par `contextMenuOpen` /
   * `onContextMenuOpenChange` (mode contrôlé) ou par la carte elle-même
   * (clic droit = ouvrir/fermer, clic ailleurs/Echap/scroll = fermer).
   */
  contextMenuContent?: React.ReactNode;
  /** Mode contrôlé de l'ouverture du menu contextuel. */
  contextMenuOpen?: boolean;
  /** Appelé à chaque demande d'ouverture/fermeture du menu contextuel. */
  onContextMenuOpenChange?: (open: boolean) => void;
  /** Classe du conteneur positionné du menu contextuel (défaut : sous la carte, à gauche). */
  contextMenuClassName?: string;
}
