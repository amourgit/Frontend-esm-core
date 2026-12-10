import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { PasswordIcon, showModal } from '@egen-civitas/ui-kit/internal';
import { PanelItem } from '@egen-civitas/ui-kit';
import { ChevronRight } from 'lucide-react';

/** Option « Mot de passe » du panneau utilisateur (slot `user-panel-slot`) : ouvre la modale de changement. */
const ChangePasswordLink: React.FC = () => {
  const { t } = useTranslation();

  const launchChangePasswordModal = useCallback(() => {
    const dispose = showModal('change-password-modal', {
      closeModal: () => dispose(),
      size: 'sm',
    });
  }, []);

  return (
    <PanelItem
      aria-label={t('changePassword', 'ChangePassword')}
      icon={PasswordIcon}
      label={t('password', 'Password')}
      onSelect={launchChangePasswordModal}
      trailing={<ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />}
    />
  );
};

export default ChangePasswordLink;
