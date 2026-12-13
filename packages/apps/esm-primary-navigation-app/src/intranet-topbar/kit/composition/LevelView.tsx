import React, { useEffect, useRef, useState } from 'react';
import type { Device } from './model';
import { ItemAnchor, type Hosts } from './ItemHosts';
import { toStyle } from './style';
import type { TreeNode } from './tree';
import styles from './composition.module.css';

export interface ViewProps {
  hosts: Hosts;
  device: Device;
  editing: boolean;
  /** Le raccourci de déplacement est maintenu : on montre les poignées. */
  armed: boolean;
  /** La recherche occupe la première rangée en mobile. */
  takeover: boolean;
  isPersistent: (id: string) => boolean;
  isSearch: (id: string) => boolean;
}

const hiddenFor = (node: TreeNode, device: Device) =>
  Boolean(node.settings.hidden || node.settings.hideOn?.includes(device));

const sized = (node: TreeNode) => {
  const s = node.settings;
  return Boolean(s.grow || s.width || s.minWidth || s.basis || s.background || s.border || s.height);
};

const hasContent = (node: TreeNode): boolean => node.kind === 'item' || node.children.some(hasContent);

const separator = (value?: string) =>
  [
    value === 'before' || value === 'both' ? styles.sepBefore : '',
    value === 'after' || value === 'both' ? styles.sepAfter : '',
  ].join(' ');

const ResizeHandle = () => <span data-tb-resize="" aria-hidden="true" className={styles.resize} />;

/** Poignée : saisit la boîte même quand son contenu la recouvre entièrement. */
const Grip = () => <span data-tb-grip="" aria-hidden="true" className={styles.grip} />;

const Children: React.FC<ViewProps & { nodes: TreeNode[] }> = ({ nodes, ...view }) => (
  <>
    {nodes.map((node) => {
      const hidden = hiddenFor(node, view.device);
      if (hidden && !view.editing) return null;
      if (node.kind === 'item') {
        const search = view.takeover && view.isSearch(node.id);
        if (view.takeover && !search && !view.isPersistent(node.id)) return null;
        return (
          <ItemAnchor
            key={`item:${node.id}`}
            hosts={view.hosts}
            itemId={node.id}
            data-tb-key={`item:${node.id}`}
            data-tb-item={node.id}
            data-tb-takeover={search ? '' : undefined}
            className={`${styles.item} ${search ? styles.takeover : ''} ${hidden ? styles.ghost : ''}`}
            style={toStyle(node.settings)}
          />
        );
      }
      return <Region key={`region:${node.id}`} node={node} ghost={hidden} {...view} />;
    })}
  </>
);

const Region: React.FC<ViewProps & { node: TreeNode; ghost: boolean }> = ({ node, ghost, ...view }) => {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: Event) => !menu.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  const { settings } = node;
  // En affichage, une région vide et sans taille n'occupe rien.
  if (!view.editing && !view.armed && !hasContent(node) && !sized(node)) return null;
  const collapsed =
    !view.editing && (settings.collapse === 'always' || (settings.collapse === 'mobile' && view.device === 'mobile'));
  const content = <Children nodes={node.children} {...view} />;
  return (
    <div
      ref={menu}
      data-tb-key={`region:${node.id}`}
      data-tb-region={node.id}
      data-region={node.id}
      data-name={settings.name ?? 'Région'}
      className={`${styles.region} ${separator(settings.separator)} ${view.editing ? styles.editable : ''} ${ghost ? styles.ghost : ''}`}
      style={toStyle(settings)}
    >
      {settings.showLabel && settings.name && <span className={styles.label}>{settings.name}</span>}
      {collapsed ? (
        <>
          <button
            type="button"
            className={styles.more}
            aria-expanded={open}
            aria-label={`Ouvrir ${settings.name ?? 'la région'}`}
            onClick={() => setOpen((o) => !o)}
          >
            ⋯
          </button>
          {open && <div className={styles.popover}>{content}</div>}
        </>
      ) : (
        content
      )}
      {view.editing && <ResizeHandle />}
      {view.armed && <Grip />}
    </div>
  );
};

export const LevelView: React.FC<
  ViewProps & { node: TreeNode; index: number; count: number; background: TreeNode[]; appBackground?: string }
> = ({ node, index, count, background, appBackground, ...view }) => {
  const { settings } = node;
  // Le masquage d'un niveau est décidé par `computeLevels`. La première rangée ne disparaît JAMAIS : c'est l'accès à
  // la boîte à outils.
  const ghost = hiddenFor(node, view.device);
  if (index > 0 && !view.editing && settings.hideOn?.includes(view.device)) return null;
  return (
    <div
      data-tb-key={`level:${node.id}`}
      data-tb-level={node.id}
      data-level={node.id}
      data-name={settings.name ?? node.id}
      {...(index === 0
        ? { 'data-level-first': '' }
        : { role: 'toolbar', 'aria-label': `Barre d'outils, niveau ${index + 1}` })}
      className={`${styles.level} ${separator(settings.separator)} ${view.editing ? styles.editable : ''} ${ghost ? styles.ghost : ''}`}
      // Chaque rangée est isolée : z-index décroissant pour que ses menus passent au-dessus des rangées suivantes.
      style={{ ...(appBackground ? { background: appBackground } : {}), ...toStyle(settings), zIndex: count - index }}
    >
      <div data-region="background" className={styles.background}>
        {background.map((item) => (
          <ItemAnchor key={item.id} hosts={view.hosts} itemId={item.id} data-tb-key={`item:${item.id}`} />
        ))}
      </div>
      <Children nodes={node.children} {...view} />
      {view.editing && <ResizeHandle />}
      {view.armed && <Grip />}
    </div>
  );
};
