import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { PasswordIcon, showModal } from '@egen/ui-kit/internal';
import { PanelItem } from '@egen/ui-kit';
import { navigate, useConfig } from '@egen-civitas/esm-framework';
import { type ConfigSchema } from '../config-schema';
import { ChevronRight } from 'lucide-react';

/** Option « Mot de passe » du panneau utilisateur (slot `user-panel-slot`) : ouvre la modale de changement. */
const ChangePasswordLink: React.FC = () => {
  const { t } = useTranslation();

  const externalUrl = useConfig<ConfigSchema>().provider?.changePasswordUrl;

  const launchChangePasswordModal = useCallback(() => {
    if (externalUrl) {
      navigate({ to: externalUrl });
      return;
    }
    const dispose = showModal('change-password-modal', {
      closeModal: () => dispose(),
      size: 'sm',
    });
  }, [externalUrl]);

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
