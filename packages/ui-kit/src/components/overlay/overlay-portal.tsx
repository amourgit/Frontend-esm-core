/** @category OverlayPortal */
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface OverlayPortalProps {
  children: React.ReactNode;
  /**
   * Cible DOM du portal : élément `HTMLElement` ou sélecteur CSS résolu au
   * montage. Défaut : `document.body`.
   * L'appelant choisit l'enveloppe (par ex. le conteneur officiel des overlays
   * du shell) — le composant ne connaît ni son nom ni son z-index.
   */
  container?: HTMLElement | string | null;
  className?: string;
  /**
   * Déclencheur de l'overlay. Ses clics sont ignorés : il gère lui-même son ouverture/fermeture, et un clic extérieur
   * ne doit pas la défaire (fermer puis rouvrir), quel que soit l'ordre dans lequel React applique ses mises à jour.
   */
  anchorRef?: React.RefObject<HTMLElement | null>;
  /**
   * Appelé quand l'utilisateur clique en dehors du contenu portalé :
   * n'importe quel clic du document hors de l'overlay déclenche la fermeture.
   * Les clics à l'intérieur (panneau, ses contrôles) sont ignorés.
   */
  onClose?: () => void;
}

/**
 * Enveloppe de portal générique pour les overlays rendus hors du flux
 * (position `fixed`/`absolute` vers le viewport). La cible porte seule
 * l'empilement : les enfants ne doivent pas imposer de z-index global.
 *
 * L'enveloppe rendue est volontairement transparente : `visibility` se
 * surcharge par les descendants, donc le contenu reste visible même si la
 * cible porte `visibility: hidden` (enveloppe révélée par un autre système).
 */
export const OverlayPortal: React.FC<OverlayPortalProps> = ({ children, container, className, onClose, anchorRef }) => {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = typeof container === 'string' ? document.querySelector<HTMLElement>(container) : container;
    setRoot(el ?? document.body);
  }, [container]);

  useEffect(() => {
    if (!onClose) return;
    const handleClick = (event: MouseEvent) => {
      const content = contentRef.current;
      // content null : l'overlay vient d'être démonté par ce même événement
      // (clic sur le déclencheur) — ne pas rappeler onClose, ce qui rouvre.
      const target = event.target as Node;
      if (!content || content.contains(target) || anchorRef?.current?.contains(target)) return;
      onClose();
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [onClose, anchorRef]);

  if (!root) return null;

  return createPortal(
    // `data-overlay-portal` : marque le contenu portalé pour les détecteurs de
    // « clic extérieur » (ex. useShellUiState) — un panneau de topbar vit hors
    // du DOM de son élément, ses clics restent pourtant « inside ».
    <div ref={contentRef} className={className} style={{ visibility: 'visible' }} data-overlay-portal="">
      {children}
    </div>,
    root,
  );
};

export default OverlayPortal;
