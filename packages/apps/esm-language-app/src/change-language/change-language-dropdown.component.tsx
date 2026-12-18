import React, { Suspense, lazy } from 'react';
import { OverlayPortal, StaggeredDropdown } from '@egen/ui-kit';
import { Card } from '@egen/ui-kit/components/ui/card';

const ChangeLanguagePanel = lazy(() => import('./change-language-panel.component'));

interface ChangeLanguageDropdownProps {
  /** Option qui ouvre le panneau : il s'affiche juste en dessous, comme ceux du profil et du lanceur. */
  anchorRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
}

/** Panneau de langue ancré à son option (`StaggeredDropdown`), à la place de l'ancien modal plein écran. */
export function ChangeLanguageDropdown({ anchorRef, onClose }: ChangeLanguageDropdownProps) {
  return (
    <OverlayPortal container=".egen-modals-container" onClose={onClose} anchorRef={anchorRef}>
      <StaggeredDropdown
        panelOnly
        defaultOpen
        anchorRef={anchorRef}
        renderPanel={(content: React.ReactNode) => (
          <Card
            variant="glass"
            padding="none"
            gap="none"
            data-testid="change-language-panel"
            className="w-[calc(100vw-16px)] sm:w-72"
          >
            {content}
          </Card>
        )}
      >
        <Suspense fallback={null}>
          <ChangeLanguagePanel close={onClose} />
        </Suspense>
      </StaggeredDropdown>
    </OverlayPortal>
  );
}

export default ChangeLanguageDropdown;
