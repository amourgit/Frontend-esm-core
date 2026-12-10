import React from 'react';
import { useTranslation } from 'react-i18next';
import { Switch } from '@egen-civitas/ui-kit/internal';
import { PanelItem } from '@egen-civitas/ui-kit';
import { NetworkIcon as Network_3 } from 'lucide-react';
import { getCurrentOfflineMode, setCurrentOfflineMode } from '@egen-civitas/esm-framework/src/internal';

/** Option « Mode hors ligne » du panneau utilisateur (slot `user-panel-slot`) : interrupteur dans le trailing. */
const OfflineActionsModeButton: React.FC = () => {
  const { t } = useTranslation();
  const [active, setActive] = React.useState(() => getCurrentOfflineMode().active);
  const toggle = React.useCallback(() => {
    setActive((value) => {
      const active = !value;
      setCurrentOfflineMode(active ? 'on' : 'off');
      return active;
    });
  }, []);

  return (
    <PanelItem
      aria-label="Offline mode"
      icon={Network_3}
      label={t('offlineReady', 'Offline Ready')}
      trailing={
        <Switch
          id="offlineModeSwitch"
          aria-label={t('offlineReady', 'Offline Ready')}
          checked={active}
          onCheckedChange={toggle}
        />
      }
    />
  );
};

export default OfflineActionsModeButton;
