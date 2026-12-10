import React, { Suspense, lazy } from 'react';
import { CardModal } from '@egen-civitas/ui-kit/internal';
import styles from './change-language-card-modal.module.css';

const ChangeLanguageModalContent = lazy(() => import('./change-language.modal'));

interface ChangeLanguageCardModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Fenêtre de choix de la langue — `CardModal` (variante de carte `plus`, animation d'ouverture/fermeture
 * `zoom`). Le contenu reste chargé à la demande (lazy) comme l'ancienne route `modals`.
 */
export function ChangeLanguageCardModal({ open, onOpenChange }: ChangeLanguageCardModalProps) {
  return (
    <CardModal
      open={open}
      onOpenChange={onOpenChange}
      cardVariant="plus"
      animation="zoom"
      showCloseButton={false}
      style={{ width: '100%', maxWidth: '32rem' }}
      overlayClassName={styles.overlay}
      cardProps={{
        contentStyle: { padding: 0 },
        // Même rendu que le modal Apparence : verre dépoli transparent,
        // bordure en tirets (variant plus) recoloriée en --foreground.
        style: {
          background: 'color-mix(in srgb, var(--card) 30%, transparent)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderColor: 'var(--foreground)',
        },
      }}
    >
      <Suspense fallback={null}>
        <ChangeLanguageModalContent close={() => onOpenChange(false)} />
      </Suspense>
    </CardModal>
  );
}

export default ChangeLanguageCardModal;
