import React, { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MenuDivider, MenuList } from '@egen/ui-kit/internal';
import { ExtensionSlot, useAssignedExtensions, useSession } from '@egen-civitas/esm-framework';
import { OverlayPortal, StaggeredDropdown } from '@egen/ui-kit';
import { Card } from '@egen/ui-kit/components/ui/card';
import styles from './user-menu.module.css';

// =============================================================================
//  MENU UTILISATEUR — extension de la TopBar
//
//  Avatar (initiale du nom) qui ouvre un panneau entièrement alimenté par les slots `user-panel-slot`
//  et `user-panel-bottom-slot` : identité de la session (`default-user-panel`), options et déconnexion
//  (déconnexion, langue…), que d'autres apps contribuent. Rien n'est affiché si aucune extension n'y est attachée.
//
//  La TopBar passe à toute extension un `state` (reçu ici comme props) : ouverture exclusive des panneaux, recherche
//  ouverte, type d'écran. Monté hors d'une TopBar (props absentes), le menu gère lui-même son ouverture.
// =============================================================================

const PANEL_ID = 'userMenu';

interface TopBarState {
  isActivePanel?: (panelId: string) => boolean;
  togglePanel?: (panelId: string) => void;
  searchOpen?: boolean;
  isDesktop?: boolean;
}

const UserMenu: React.FC<TopBarState> = ({ isActivePanel, togglePanel, searchOpen, isDesktop }) => {
  const { t } = useTranslation();
  const session = useSession();
  const topItems = useAssignedExtensions('user-panel-slot');
  const bottomItems = useAssignedExtensions('user-panel-bottom-slot');
  const [localOpen, setLocalOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const open = isActivePanel ? isActivePanel(PANEL_ID) : localOpen;
  const toggle = () => (togglePanel ? togglePanel(PANEL_ID) : setLocalOpen((value) => !value));

  const displayName = session?.user?.person?.display ?? session?.user?.display ?? '';
  const initial = useMemo(() => (displayName ? displayName.trim().charAt(0).toUpperCase() : '?'), [displayName]);

  // Recherche ouverte sur un écran tactile : la place revient à la recherche.
  if (searchOpen && isDesktop === false) return null;
  if (topItems.length === 0 && bottomItems.length === 0) return null;

  return (
    <div className="relative overflow-visible items-center shrink-0 flex">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('userMenuTooltip', 'Mon compte : {{name}}', { name: displayName })}
        title={displayName}
        data-tutorial-target="user-settings"
        className={`w-5.5 h-5.5 sm:w-6 sm:h-6 rounded-full overflow-hidden border shadow-2xs shrink-0 ml-0.5 sm:ml-1 cursor-pointer transition-all duration-150 hover:ring-2 hover:ring-(--primary)/50 flex items-center justify-center p-0 focus:outline-none aspect-square text-(--primary-foreground) text-[10px] font-bold bg-card ${
          open ? 'border-(--primary) ring-2 ring-(--primary)/50' : 'border-border hover:border-(--primary)'
        }`}
      >
        {initial}
      </button>

      {open && (
        <OverlayPortal container=".egen-modals-container" onClose={toggle} anchorRef={buttonRef}>
          <StaggeredDropdown
            panelOnly
            defaultOpen
            anchorRef={buttonRef}
            renderPanel={(content: React.ReactNode) => (
              <Card variant="glass" padding="xs" gap="none" className="w-fit min-w-64 max-w-[calc(100vw-16px)]">
                {content}
              </Card>
            )}
          >
            {/* Tout le contenu du panneau vient des slots : l'identité de session est la
              contribution `default-user-panel` (user-panel-slot), les options des autres apps
              suivent, la déconnexion ferme via user-panel-bottom-slot. Rien n'est codé en dur ici. */}
            <div role="menu" aria-label={t('userMenu', 'Menu utilisateur')}>
              <MenuList
                role="list"
                className={styles.switcher}
                aria-label={t('userMenuOptions', 'Options du menu utilisateur')}
              >
                <ExtensionSlot className={styles.fullWidth} name="user-panel-slot" />
                {bottomItems.length > 0 && <MenuDivider className={styles.divider} aria-hidden="true" />}
                <ExtensionSlot className={styles.fullWidth} name="user-panel-bottom-slot" />
              </MenuList>
            </div>
          </StaggeredDropdown>
        </OverlayPortal>
      )}
    </div>
  );
};

export default UserMenu;
