import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { StaggeredDropdown } from '../../../../components/navigation/staggered-dropdown';
import { MenuDivider, MenuItem, MenuList } from '../../navigation/menu-list';
import { Card } from '../../ui/card';
import { buildRailMenu } from './rail-menu';
import { toolWindowTitle, type ToolWindow } from './use-tool-windows';
import type { RailGroupKey } from './rail-layout';
import styles from './workbench.module.css';

/**
 * Menu contextuel d'une option de rail : même panneau « glass » que le menu du profil dans la TopBar
 * (`StaggeredDropdown` en `panelOnly` + `Card variant="glass"`), positionné au point du clic. Alternative au
 * glisser-déposer (clavier, lecteurs d'écran, précision). Son contenu vient des sections de `rail-menu.ts`.
 */
export function RailContextMenu({
  tool,
  x,
  y,
  groups,
  onClose,
}: {
  tool: ToolWindow;
  x: number;
  y: number;
  groups: Readonly<Record<RailGroupKey, readonly string[]>>;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [point, setPoint] = useState({ x, y });
  const title = toolWindowTitle(tool);
  const sections = useMemo(() => buildRailMenu({ tool, groups }), [tool, groups]);

  // Garde le menu dans la fenêtre (tailles de mise en page : indifférentes à l'animation d'ouverture), puis donne
  // le focus au premier élément actif.
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    setPoint({
      x: Math.max(4, Math.min(x, window.innerWidth - node.offsetWidth - 4)),
      y: Math.max(4, Math.min(y, window.innerHeight - node.offsetHeight - 4)),
    });
    node.querySelector<HTMLButtonElement>('button:not([disabled])')?.focus();
  }, [x, y]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) onClose();
    };
    const onBlur = () => onClose();
    document.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onBlur);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onBlur);
    };
  }, [onClose]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const buttons = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('button:not([disabled])') ?? []);
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      onClose();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      buttons[(index + step + buttons.length) % buttons.length]?.focus();
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      buttons[event.key === 'Home' ? 0 : buttons.length - 1]?.focus();
    }
  };

  return createPortal(
    <div
      ref={ref}
      data-testid="workbench-rail-menu"
      className={styles.railMenu}
      style={{ left: point.x, top: point.y }}
      onKeyDown={onKeyDown}
      onContextMenu={(event) => event.preventDefault()}
    >
      <StaggeredDropdown
        panelOnly
        defaultOpen
        panelClassName="z-[9999]"
        renderPanel={(content: React.ReactNode) => (
          <Card variant="glass" padding="xs" gap="none" className="w-fit min-w-52 max-w-[calc(100vw-16px)]">
            {content}
          </Card>
        )}
      >
        <MenuList aria-label={`Options de ${title}`}>
          <li role="presentation" className={styles.railMenuTitle}>
            {title}
          </li>
          {sections.map((section, index) => {
            const radio = section.kind === 'radio';
            return (
              <React.Fragment key={section.id}>
                {index > 0 && <MenuDivider aria-hidden="true" />}
                {section.label && (
                  <li role="presentation" className={styles.railMenuSectionLabel}>
                    {section.label}
                  </li>
                )}
                {section.items.map((item) => (
                  <MenuItem
                    key={item.id}
                    role={radio ? 'menuitemradio' : 'menuitem'}
                    aria-checked={radio ? Boolean(item.checked) : undefined}
                    data-testid={`workbench-rail-menu-${item.id}`}
                    className={radio ? `${styles.railMenuItem} ${styles.railMenuRadio}` : styles.railMenuItem}
                    disabled={item.disabled}
                    onClick={() => {
                      onClose();
                      item.run();
                    }}
                  >
                    <span className={styles.railMenuLabel}>{item.label}</span>
                    {item.hint && <span className={styles.railMenuHint}>{item.hint}</span>}
                  </MenuItem>
                ))}
              </React.Fragment>
            );
          })}
        </MenuList>
      </StaggeredDropdown>
    </div>,
    document.body,
  );
}
