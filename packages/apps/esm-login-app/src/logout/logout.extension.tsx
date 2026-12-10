import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@egen-civitas/esm-framework';
import { PanelItem } from '@egen-civitas/ui-kit';
import { LogOut } from 'lucide-react';

/** Option « Déconnexion » du panneau utilisateur (slot `user-panel-bottom-slot`). */
const Logout: React.FC = () => {
  const { t } = useTranslation();

  const handleLogout = useCallback(() => {
    navigate({ to: '${egenSpaBase}/logout' });
  }, []);

  return (
    <PanelItem
      aria-label={t('logout', 'Logout')}
      icon={LogOut}
      label={t('logout', 'Logout')}
      destructive
      onSelect={handleLogout}
    />
  );
};

export default Logout;
