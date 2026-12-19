import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { StaggeredDropdown } from '../../../../components/navigation/staggered-dropdown';
import { MenuDivider, MenuItem, MenuList } from '../../navigation/menu-list';
import { Card } from '../../ui/card';
import { buildRailGroupMenu, buildRailMenu } from './rail-menu';
import { toolWindowTitle, type ToolWindow } from './use-tool-windows';
import { parseRailGroupKey, type RailGroupKey, type RailSide } from './rail-layout';
import styles from './workbench.module.css';

/** Rectangle de l'option qui ouvre le menu (coordonnées fenêtre). */
export interface RailMenuAnchor {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/** Écart entre le bord du bouton et le menu : il ne colle pas au rail. */
const MENU_GAP = 14;
/** Remontée du menu : sa première ligne se trouve à la hauteur de l'option (compense le padding du panneau). */
const MENU_RISE = 8;
const VIEWPORT_MARGIN = 4;

/** Ce que le menu règle : une option, ou tout un groupe d'options (clic droit sur le groupe). */
export type RailMenuTarget =
  | { kind: 'tool'; tool: ToolWindow }
  | { kind: 'group'; key: RailGroupKey; label: string; tools: readonly ToolWindow[] };

/**
 * Menu contextuel d'une option de rail : même panneau « glass » que le menu du profil dans la TopBar
 * (`StaggeredDropdown` en `panelOnly` + `Card variant="glass"`), positionné au point du clic. Alternative au
 * glisser-déposer (clavier, lecteurs d'écran, précision). Son contenu vient des sections de `rail-menu.ts`.
 */
export function RailContextMenu({
  target,
  anchor,
  groups,
  onClose,
}: {
  target: RailMenuTarget;
  anchor: RailMenuAnchor;
  groups: Readonly<Record<RailGroupKey, readonly string[]>>;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const title = target.kind === 'tool' ? toolWindowTitle(target.tool) : target.label;
  const sections = useMemo(
    () => (target.kind === 'tool' ? buildRailMenu({ tool: target.tool, groups }) : buildRailGroupMenu(target)),
    [target, groups],
  );

  // Placement : du côté de l'écran opposé au rail (rail gauche → menu à droite du bouton, rail droit → à gauche),
  // à la hauteur de l'option, puis recalage dans la fenêtre. Les tailles de mise en page ne dépendent pas de
  // l'animation d'ouverture. Le focus va au premier élément actif.
  const { top, left, right } = anchor;
  const side: RailSide = target.kind === 'tool' ? target.tool.position.rail : (parseRailGroupKey(target.key)?.rail ?? 'left');
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const width = node.offsetWidth;
    const height = node.offsetHeight;
    const clamp = (value: number, size: number, max: number) =>
      Math.max(VIEWPORT_MARGIN, Math.min(value, max - size - VIEWPORT_MARGIN));
    setPoint({
      x: clamp(side === 'left' ? right + MENU_GAP : left - MENU_GAP - width, width, window.innerWidth),
      y: clamp(top - MENU_RISE, height, window.innerHeight),
    });
    node.querySelector<HTMLButtonElement>('button:not([disabled])')?.focus();
  }, [top, left, right, side]);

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
      style={point ? { left: point.x, top: point.y } : { left: 0, top: 0, visibility: 'hidden' }}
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
