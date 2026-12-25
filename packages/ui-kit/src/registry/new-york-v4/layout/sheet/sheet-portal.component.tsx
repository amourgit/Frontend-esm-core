/** @category Sheet */
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './sheet.module.css';

export interface SheetPortalProps {
  children: React.ReactNode;
  /**
   * Cible du portal : élément DOM ou sélecteur CSS (ex.
   * `'.egen-modals-container'` — l'enveloppe modale du shell, z-index élevé).
   * Défaut : `document.body`.
   */
  container?: HTMLElement | string;
  className?: string;
}

export const SheetPortal: React.FC<SheetPortalProps> = ({ children, container, className }) => {
  const [mounted, setMounted] = useState(false);
  const [portalRoot, setPortalRoot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Résolution côté client (le sélecteur peut pointer une enveloppe montée
  // par le shell après le premier rendu).
  useEffect(() => {
    const el = typeof container === 'string' ? document.querySelector<HTMLElement>(container) : container;
    setPortalRoot(el ?? document.body);
  }, [container]);

  if (!mounted || !portalRoot || typeof document === 'undefined') {
    return null;
  }

  const portalContent = (
    // Enveloppe transparente : `visibility` se surcharge par les descendants,
    // ce qui rend le panneau visible même si la cible porte `visibility: hidden`
    // (enveloppe gérée ailleurs, ex. `.egen-modals-container`).
    <div className={className ? `${styles.portalHost} ${className}` : styles.portalHost}>
      {children}
    </div>
  );

  return createPortal(portalContent, portalRoot);
};
