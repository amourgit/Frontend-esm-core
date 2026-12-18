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
export const OverlayPortal: React.FC<OverlayPortalProps> = ({ children, container, className, onClose }) => {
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
      if (!content || content.contains(event.target as Node)) return;
      onClose();
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [onClose]);

  if (!root) return null;

  return createPortal(
    <div ref={contentRef} className={className} style={{ visibility: 'visible' }}>
      {children}
    </div>,
    root,
  );
};

export default OverlayPortal;
