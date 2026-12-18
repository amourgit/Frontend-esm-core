import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ExternalLink } from 'lucide-react';
import {
  ConfigurableLink,
  Extension,
  ExtensionSlot,
  useAssignedExtensions,
  useConfig,
} from '@egen-civitas/esm-framework';
import { OverlayPortal, StaggeredDropdown } from '@egen/ui-kit';
import { Card } from '@egen/ui-kit/components/ui/card';
import { useApplicationCatalog } from '../catalog/application-catalog';
import { type ConfigSchema } from '../config-schema';
import { AppMenuTile } from './app-menu-tile.component';
import { OptionButton } from './option-button.component';
import styles from './launcher.module.css';

// =============================================================================
//  LANCEUR D'APPLICATIONS — extension de la TopBar
//
//  Bouton en grille + panneau : extensions du slot `app-menu-slot` (chaque app y déclare sa tuile) et liens externes
//  de la configuration (`externalRefLinks`). Le badge reflète le nombre réel de tuiles ; sans tuile, rien ne s'affiche.
//
//  La TopBar passe à toute extension un `state` (reçu ici comme props). Monté hors d'une TopBar (props absentes), le
//  lanceur gère lui-même son ouverture.
// =============================================================================

const PANEL_ID = 'appMenu';

interface TopBarState {
  isActivePanel?: (panelId: string) => boolean;
  togglePanel?: (panelId: string) => void;
  searchOpen?: boolean;
  isDesktop?: boolean;
  isMobile?: boolean;
}

const GridGlyph: React.FC = () => (
  <div className="w-4.5 h-4.5 sm:w-5 sm:h-5 flex flex-wrap gap-0.5 items-center justify-center p-0.5">
    {[0, 1, 2, 3].map((i) => (
      <div key={i} className="w-1.5 h-1.5 rounded-[2px] bg-current" />
    ))}
  </div>
);

const Launcher: React.FC<TopBarState> = ({ isActivePanel, togglePanel, searchOpen, isDesktop, isMobile }) => {
  const { t } = useTranslation();
  const config = useConfig<ConfigSchema>();
  const appMenuItems = useAssignedExtensions('app-menu-slot');
  const { applications } = useApplicationCatalog();
  const [localOpen, setLocalOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const externalLinks = config?.externalRefLinks ?? [];
  const total = appMenuItems.length + externalLinks.length;
  const open = isActivePanel ? isActivePanel(PANEL_ID) : localOpen;
  const toggle = () => (togglePanel ? togglePanel(PANEL_ID) : setLocalOpen((value) => !value));

  // Mobile : pas de lanceur ; recherche ouverte sur tactile : la place revient à la recherche.
  if (isMobile) return null;
  if (searchOpen && isDesktop === false) return null;
  if (total === 0 && applications.length === 0) return null;

  return (
    <div className="relative overflow-visible items-center flex">
      <OptionButton
        ref={buttonRef}
        label={t('AppMenuTooltip', 'Applications')}
        active={open}
        badge={total > 9 ? '9+' : total}
        onClick={toggle}
        icon={<GridGlyph />}
        className="text-(--primary) hover:text-(--primary)"
      />{' '}
      {open && (
        <OverlayPortal container=".egen-modals-container" onClose={toggle} anchorRef={buttonRef}>
          <StaggeredDropdown
            panelOnly
            defaultOpen
            anchorRef={buttonRef}
            renderPanel={(content: React.ReactNode) => (
              <Card variant="glass" padding={12} gap="none" className="w-[calc(100vw-16px)] sm:w-80">
                {content}
              </Card>
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm text-foreground tracking-tight">
                {t('applications', 'Applications')}
              </span>
              <ConfigurableLink
                to="${egenSpaBase}/apps"
                onBeforeNavigate={toggle}
                className="rounded-md px-2 py-1 text-xs font-medium text-(--primary) no-underline transition-colors hover:bg-(--muted) focus-visible:outline-2 focus-visible:outline-(--ring)"
              >
                {t('seeAll', 'Voir tout')}
              </ConfigurableLink>
            </div>
            <div className={styles.grid} role="menu" aria-label={t('applications', 'Applications')}>
              <ExtensionSlot className={styles.gridSlot} name="app-menu-slot">
                {(extension, state) => (
                  <AppMenuTile key={extension.id} meta={extension.meta} name={extension.name}>
                    <Extension state={state} />
                  </AppMenuTile>
                )}
              </ExtensionSlot>
              {externalLinks.map((link) => (
                <a
                  key={link.redirect}
                  target="_blank"
                  rel="noopener noreferrer"
                  href={link.redirect}
                  className={styles.gridItem}
                >
                  <span className={styles.gridItemIcon}>
                    <ExternalLink size={16} />
                  </span>
                  <span className={styles.gridItemLabel}>{t(link.title)}</span>
                </a>
              ))}
            </div>
          </StaggeredDropdown>
        </OverlayPortal>
      )}
    </div>
  );
};

export default Launcher;
