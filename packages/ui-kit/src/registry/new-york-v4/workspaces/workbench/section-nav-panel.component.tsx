import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { isNavEntryMeta, TOPBAR_NAV_SLOT, type NavEntryMeta } from '@egen-civitas/esm-extensions';
import { navigate } from '@egen-civitas/esm-navigation';
import { useAssignedExtensions } from '@egen-civitas/esm-react-utils';
import { translateModule, useModuleTranslations } from '../../lib/module-translations';
import { resolveWorkbenchIcon } from './workbench-icons';
import styles from './section-nav-panel.module.css';

/**
 * Nœud de l'arbre de navigation d'une section du rail gauche.
 *
 * Arborescence récursive à profondeur illimitée déclarée par l'app. Le panneau
 * applique le design « sidebar sub-menu » : chaque nœud racine devient une
 * section (titre + barre de couleur), ses descendants deviennent des items
 * suspendus à l'arbre — chaque niveau de profondeur ajoute un tronçon de
 * branche et un cran d'indentation. `tone` définit la teinte de la section.
 */
export interface SectionNavNode {
  /** Identifiant stable du nœud (unique parmi ses frères). */
  key: string;
  /** Libellé par défaut, utilisé si `labelKey` n'a pas de traduction. */
  label: string;
  /** Clé de traduction du libellé (optionnelle). */
  labelKey?: string;
  /** Nom d'icône lucide, résolu dans la liste blanche du workbench. */
  icon?: string;
  /** Route cible (feuilles), relative à la base SPA (ex. `rh/personnes`). */
  route?: string;
  /** Description par défaut (info-bulle). */
  description?: string;
  descriptionKey?: string;
  /** Teinte CSS de la section (ex. `light-dark(oklch(...), oklch(...))`). */
  tone?: string;
  /** Badge affiché sur la feuille. */
  badge?: string | number;
  /** Module propriétaire des clés de traduction (défaut : `moduleName` du panneau). */
  moduleName?: string;
  /** Sous-niveaux — récursif, profondeur illimitée. */
  children?: SectionNavNode[];
  /** Données libres propres à l'app, non interprétées par le panneau. */
  meta?: Record<string, unknown>;
}

/** Champs de regroupement optionnels des entrées `NavEntryMeta` (mode legacy). */
interface SubNavMeta {
  subgroup?: string;
  subgroupLabel?: string;
  subgroupLabelKey?: string;
}

type LegacyNavMeta = NavEntryMeta & SubNavMeta;

export interface SectionNavPanelProps {
  /** Section (`NavEntryMeta.section`) dont le panneau liste les sous-options. */
  section: string;
  /**
   * Arbre de navigation complet fourni par l'app (prioritaire).
   * À défaut, le panneau dérive l'arborescence des entrées `topbar-nav-slot`
   * de la section (`group` / `subgroup` / entrée).
   */
  tree?: SectionNavNode[];
  /** Module utilisé pour traduire les `labelKey`/`descriptionKey` du `tree`. */
  moduleName?: string;
}

const text = translateModule;

/** Route courante, relative à la base SPA, sans slash de tête ni de queue (ex. `annuaire/contacts`). */
function currentRoute(): string {
  const base = window.getEgenSpaBase().replace(/\/$/, '');
  const path = window.location.pathname;
  return (path.startsWith(base) ? path.slice(base.length) : path).replace(/^\/+|\/+$/g, '');
}

const matches = (route: string, current: string) => current === route || current.startsWith(`${route}/`);

function useCurrentRoute(): string {
  const [route, setRoute] = useState(currentRoute);
  useEffect(() => {
    const update = () => setRoute(currentRoute());
    window.addEventListener('single-spa:routing-event', update);
    window.addEventListener('popstate', update);
    update();
    return () => {
      window.removeEventListener('single-spa:routing-event', update);
      window.removeEventListener('popstate', update);
    };
  }, []);
  return route;
}

const joinPath = (parent: string, key: string) => (parent ? `${parent}/${key}` : key);

interface TreeItem {
  node: SectionNavNode;
  path: string;
}

interface NavSection {
  node: SectionNavNode;
  path: string;
  /** Enfants directs du nœud section — chacun peut à son tour avoir des `children`. */
  items: TreeItem[];
}

/** Feuilles de l'arbre, avec leur chemin complet (pour la détection de route active). */
function flattenLeaves(nodes: SectionNavNode[], path = ''): TreeItem[] {
  const out: TreeItem[] = [];
  for (const node of nodes) {
    const nodePath = joinPath(path, node.key);
    if (node.children?.length) out.push(...flattenLeaves(node.children, nodePath));
    else out.push({ node, path: nodePath });
  }
  return out;
}

/** Modules à charger pour les traductions : slot + prop + modules déclarés dans l'arbre. */
function collectModuleNames(nodes: SectionNavNode[], into: Set<string>) {
  for (const node of nodes) {
    if (node.moduleName) into.add(node.moduleName);
    if (node.children?.length) collectModuleNames(node.children, into);
  }
}

// ---------------------------------------------------------------------------
// Design « sidebar sub-menu » : une section ouverte à la fois, items suspendus
// à un arbre SVG, branche colorée sur le chemin de l'item actif.
// ---------------------------------------------------------------------------

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const FOLD = { duration: 0.32, ease: EASE_OUT };
const SLIDE = { type: 'spring', visualDuration: 0.35, bounce: 0.12 } as const;
const TITLE = 44;
const ROW = 38;
const TRUNK = 8;
const BEND = 7;
const REACH = 22;
/** Décalage horizontal par niveau de profondeur (tronçon de branche + indentation). */
const LEVEL = 24;

const rowMiddle = (i: number) => i * ROW + ROW / 2;
/** Branche à un niveau de profondeur `d` : même géométrie qu'au niveau 0, décalée de `d × LEVEL`. */
const trunkX = (d: number) => TRUNK + d * LEVEL;
const branchAt = (x: number, y: number) => `M${x} ${y - BEND} Q${x} ${y} ${x + BEND} ${y} H${x + (REACH - TRUNK)}`;

// Teinte dérivée par défaut quand le nœud ne déclare pas `tone` : hue distincte
// par index, même recette light/dark que le design.
function deriveTone(index: number): string {
  const hue = (index * 47 + 30) % 360;
  return `light-dark(oklch(0.60 0.17 ${hue}), oklch(0.73 0.14 ${hue}))`;
}

const query = '(prefers-reduced-motion: reduce)';
const mediaQuery = () => (typeof window.matchMedia === 'function' ? window.matchMedia(query) : null);
function subscribeReducedMotion(onChange: () => void) {
  const media = mediaQuery();
  if (!media) return () => {};
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}
function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => mediaQuery()?.matches ?? false,
    () => false,
  );
}

/** Ligne visible de l'arbre dans une section : un item, à une profondeur donnée. */
interface NavRow {
  item: TreeItem;
  /** Profondeur dans la section (0 = enfant direct du titre de section). */
  depth: number;
  /** Chemin du nœud parent (`''` pour les enfants directs de la section). */
  parentPath: string;
  /** Rang dans la liste visible (pour la géométrie SVG). */
  index: number;
  hasChildren: boolean;
  expanded: boolean;
}

/** Aplati l'arbre en lignes visibles (DFS), en respectant l'état replié de chaque parent. */
function collectRows(
  items: TreeItem[],
  depth: number,
  parentPath: string,
  isExpanded: (path: string) => boolean,
  out: NavRow[] = [],
): NavRow[] {
  for (const item of items) {
    const children = item.node.children;
    const hasChildren = Boolean(children?.length);
    const expanded = hasChildren && isExpanded(item.path);
    out.push({ item, depth, parentPath, index: out.length, hasChildren, expanded });
    if (expanded && children?.length) {
      const childItems = children.map((child) => ({
        node: child,
        path: joinPath(item.path, child.key),
      }));
      collectRows(childItems, depth + 1, item.path, isExpanded, out);
    }
  }
  return out;
}

function Branches({
  rows,
  activePath,
  reduceMotion,
  renderRow,
}: {
  rows: NavRow[];
  activePath: string | null;
  reduceMotion: boolean;
  renderRow: (row: NavRow, active: boolean) => React.ReactNode;
}) {
  const last = rows.length - 1;

  // Groupes de frères visibles : même parent + même profondeur → un tronçon de tronc.
  const groups = new Map<string, NavRow[]>();
  const rowByPath = new Map<string, NavRow>();
  for (const row of rows) {
    const groupKey = `${row.parentPath}${row.depth}`;
    const group = groups.get(groupKey);
    if (group) group.push(row);
    else groups.set(groupKey, [row]);
    rowByPath.set(row.item.path, row);
  }

  const rowBottom = (path: string) => {
    const parent = rowByPath.get(path);
    return parent ? parent.index * ROW + ROW : 0;
  };

  // Arbre gris : un tronc par groupe de frères + une branche par item.
  const tree: string[] = [];
  groups.forEach((siblings) => {
    const depth = siblings[0].depth;
    const x = trunkX(depth);
    const topY = depth === 0 ? 0 : rowBottom(siblings[0].parentPath);
    const bottomY = siblings[siblings.length - 1].index * ROW + ROW / 2 - BEND;
    tree.push(`M${x} ${topY} V${bottomY}`);
    for (const sibling of siblings) {
      tree.push(branchAt(x, sibling.index * ROW + ROW / 2));
    }
  });
  const treePath = tree.join(' ');

  // Chemin actif : la feuille active et ses ancêtres forment une chaîne de lignes
  // (ordre DFS = ancêtres avant descendants).
  const litRows = activePath
    ? rows.filter((row) => row.item.path === activePath || activePath.startsWith(`${row.item.path}/`))
    : [];
  const activeIndex = litRows.length ? litRows[litRows.length - 1].index : -1;

  // La branche colorée descend chaque niveau vers l'ancêtre de ce niveau ;
  // le dernier tronçon (vers la feuille) est interpolé par la motion value.
  const y = useMotionValue(activeIndex >= 0 ? rowMiddle(activeIndex) : 0);
  const lit = useTransform(y, (v) =>
    litRows
      .map((row, i) => {
        const isLast = i === litRows.length - 1;
        const target = isLast ? v : rowMiddle(row.index);
        const x = trunkX(row.depth);
        const topY = row.depth === 0 ? 0 : rowBottom(row.parentPath);
        return `M${x} ${topY} V${target - BEND} ${branchAt(x, target)}`;
      })
      .join(' '),
  );
  useEffect(() => {
    const target = rowMiddle(Math.max(activeIndex, 0));
    if (reduceMotion) y.jump(target);
    else animate(y, target, SLIDE);
  }, [activeIndex, reduceMotion, y]);

  return (
    <div className={styles.items}>
      {rows.length > 0 && (
        <svg
          aria-hidden
          className={styles.tree}
          width={REACH + rows.reduce((max, row) => Math.max(max, row.depth), 0) * LEVEL}
          height={rows.length * ROW}
          fill="none"
          strokeWidth={1.25}
          strokeLinecap="round"
        >
          {treePath && <path d={treePath} className={styles.treeBase} />}
          {activeIndex >= 0 && (
            <motion.path
              d={lit}
              className={styles.treeLit}
              initial={reduceMotion ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.4, ease: EASE_OUT, delay: 0.08 }}
            />
          )}
        </svg>
      )}
      <ul className={styles.itemList}>
        {rows.map((row) => (
          <motion.li
            key={row.item.path}
            initial={reduceMotion ? false : { opacity: 0, y: -4, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.28, ease: EASE_OUT, delay: 0.05 + row.index * 0.04 }}
          >
            {renderRow(row, row.item.path === activePath)}
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Panneau de navigation du rail gauche d'une section — design « sidebar sub-menu ».
 *
 * Deux sources de données :
 * - `tree` : arborescence complète fournie par l'app (voir {@link SectionNavNode}) ;
 * - à défaut, dérivation depuis les entrées `NavEntryMeta` de la section sur le slot
 *   `topbar-nav-slot` (regroupées par `group`, sous-groupées par `subgroup`).
 *
 * Chaque nœud racine est une section : un seul est ouvert à la fois, sa barre de
 * couleur coulisse le long du rail, ses items pendent à l'arbre SVG et la branche
 * de l'item actif est tracée dans la teinte de la section. Les parents affichent
 * un chevron et déplient leurs enfants par niveau de profondeur illimité ; un clic
 * sur une feuille navigue vers sa route.
 *
 * À utiliser comme composant d'une extension du slot `shell-rail-left-slot` déclarée avec
 * `meta.global: true` (voir `ToolWindowMeta`).
 */
export function SectionNavPanel({ section, tree, moduleName }: SectionNavPanelProps) {
  const assigned = useAssignedExtensions(TOPBAR_NAV_SLOT);
  const route = useCurrentRoute();
  const reduceMotion = useReducedMotion();
  const [selected, setSelected] = useState<string | null>(null);
  const [manualOpen, setManualOpen] = useState<string | null>(null);
  /** État replié/déplié par item (`path` → booléaire) ; réinitialisé à chaque changement de route. */
  const [toggled, setToggled] = useState<Record<string, boolean>>({});

  // Arborescence fournie par l'app, ou dérivée des entrées du slot (mode legacy).
  const nodes = useMemo<SectionNavNode[]>(() => {
    if (tree?.length) return tree;
    const roots: SectionNavNode[] = [];
    const groups = new Map<string, SectionNavNode & { children: SectionNavNode[] }>();
    const blocks = new Map<string, SectionNavNode & { children: SectionNavNode[] }>();
    for (const extension of assigned) {
      if (!isNavEntryMeta(extension.meta) || extension.meta.section !== section) continue;
      const meta = extension.meta as LegacyNavMeta;
      const leaf: SectionNavNode = {
        key: extension.name,
        label: meta.label,
        labelKey: meta.labelKey,
        icon: meta.icon,
        route: meta.route,
        description: meta.description,
        descriptionKey: meta.descriptionKey,
        moduleName: extension.moduleName,
      };
      const groupKey = meta.group ?? '';
      if (!groupKey) {
        roots.push(leaf);
        continue;
      }
      let group = groups.get(groupKey);
      if (!group) {
        group = {
          key: `g:${groupKey}`,
          label: meta.groupLabel ?? meta.group,
          labelKey: meta.groupLabelKey,
          moduleName: extension.moduleName,
          children: [],
        };
        groups.set(groupKey, group);
        roots.push(group);
      }
      let parent = group;
      if (meta.subgroup) {
        const blockKey = `${groupKey}/${meta.subgroup}`;
        let block = blocks.get(blockKey);
        if (!block) {
          block = {
            key: `s:${meta.subgroup}`,
            label: meta.subgroupLabel ?? meta.subgroup,
            labelKey: meta.subgroupLabelKey,
            moduleName: extension.moduleName,
            children: [],
          };
          blocks.set(blockKey, block);
          group.children.push(block);
        }
        parent = block;
      }
      parent.children.push(leaf);
    }
    return roots;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tree, assigned, section]);

  // Modules dont les traductions sont nécessaires (slot + arbre + prop).
  const moduleNames = useMemo(() => {
    const names = new Set(assigned.map((extension) => extension.moduleName));
    if (moduleName) names.add(moduleName);
    collectModuleNames(nodes, names);
    return [...names];
  }, [assigned, nodes, moduleName]);
  useModuleTranslations(moduleNames);

  const nodeText = (node: SectionNavNode, key?: string, fallback?: string) =>
    text(node.moduleName ?? moduleName ?? '', key, fallback ?? '');

  // Sections du design : chaque nœud racine, items = ses enfants directs
  // (l'arborescence complète est conservée dans `node.children`).
  const sections = useMemo<NavSection[]>(
    () =>
      nodes.map((node, index) => {
        const nodePath = node.key;
        const items = (node.children ?? []).map((child) => ({
          node: child,
          path: joinPath(nodePath, child.key),
        }));
        return {
          node: { ...node, tone: node.tone ?? deriveTone(index) },
          path: nodePath,
          items,
        };
      }),
    [nodes],
  );

  // Toutes les feuilles de l'arbre pour la détection de la route active.
  const leaves = useMemo(() => flattenLeaves(nodes), [nodes]);

  // Feuille active : route la plus spécifique ; à route égale, celle qui vient d'être cliquée.
  const activePath = useMemo(() => {
    const candidates = leaves.filter(({ node }) => node.route && matches(node.route, route));
    if (candidates.length === 0) return null;
    const longest = Math.max(...candidates.map(({ node }) => node.route!.length));
    const best = candidates.filter(({ node }) => node.route!.length === longest);
    return (best.find(({ path }) => path === selected) ?? best[0]).path;
  }, [leaves, route, selected]);

  // Section contenant la feuille active (pour ouvrir la bonne section au changement de route).
  const activeSectionPath = useMemo(() => {
    if (!activePath) return null;
    const section = sections.find((s) => activePath === s.path || activePath.startsWith(`${s.path}/`));
    return section?.path ?? null;
  }, [sections, activePath]);

  // La section ouverte suit la route ; un clic manuel l'ouvre jusqu'au prochain changement de route.
  useEffect(() => {
    if (activeSectionPath) setManualOpen(activeSectionPath);
  }, [activeSectionPath]);

  // Les parents sont dépliés par défaut ; à chaque changement de route on repart
  // de l'état par défaut (l'item actif reste visible).
  useEffect(() => {
    setToggled({});
  }, [activePath]);

  const openPath = manualOpen ?? activeSectionPath ?? sections[0]?.path ?? null;
  const openIndex = Math.max(
    sections.findIndex((s) => s.path === openPath),
    0,
  );

  if (sections.length === 0) return null;

  const isExpanded = (path: string) => toggled[path] ?? true;

  const nodeDescription = (node: SectionNavNode) =>
    node.description ? nodeText(node, node.descriptionKey, node.description) : undefined;

  const renderRow =
    (section: NavSection) =>
    (row: NavRow, active: boolean): React.ReactNode => {
      const { node } = row.item;
      const label = nodeText(node, node.labelKey, node.label);
      const Icon = resolveWorkbenchIcon(node.icon);
      const description = nodeDescription(node);
      const toneStyle = { '--tone': section.node.tone } as React.CSSProperties;
      const indent = { paddingLeft: `${30 + row.depth * LEVEL}px` } as React.CSSProperties;
      const inner = (
        <>
          <span className={styles.itemIcon}>
            {Icon && <Icon size={17} aria-hidden="true" className={styles.itemIconSvg} />}
          </span>
          <span className={styles.itemLabel}>{label}</span>
          {node.badge !== undefined && node.badge !== '' && <span className={styles.itemBadge}>{node.badge}</span>}
          {row.hasChildren && (
            <span className={styles.itemChevron} data-open={row.expanded} aria-hidden="true">
              <ChevronRight size={14} />
            </span>
          )}
        </>
      );

      // Parent : le clic déplie/replie ses enfants (prioritaire sur la route).
      if (row.hasChildren) {
        return (
          <button
            type="button"
            className={styles.itemButton}
            style={{ ...toneStyle, ...indent }}
            data-active="false"
            aria-expanded={row.expanded}
            title={description}
            onClick={() => setToggled((t) => ({ ...t, [row.item.path]: !isExpanded(row.item.path) }))}
          >
            {inner}
          </button>
        );
      }
      if (!node.route) {
        return (
          <div
            className={styles.itemButton}
            data-active="false"
            data-disabled="true"
            style={{ ...toneStyle, ...indent }}
            title={description}
          >
            {inner}
          </div>
        );
      }
      return (
        <button
          type="button"
          className={styles.itemButton}
          style={{ ...toneStyle, ...indent }}
          data-active={active}
          aria-current={active ? 'page' : undefined}
          title={description}
          onClick={() => {
            setSelected(row.item.path);
            navigate({ to: `\${egenSpaBase}/${node.route}` });
          }}
        >
          {inner}
        </button>
      );
    };

  return (
    <nav className={styles.panel} data-testid={`section-nav-${section}`} aria-label={section}>
      <div className={styles.rail}>
        <span aria-hidden className={styles.railLine} />
        <motion.span
          aria-hidden
          className={styles.bar}
          initial={false}
          animate={{ y: openIndex * TITLE }}
          transition={reduceMotion ? { duration: 0 } : SLIDE}
          style={{ backgroundColor: sections[openIndex]?.node.tone }}
        />
        {sections.map((s) => {
          const open = s.path === openPath;
          const title = nodeText(s.node, s.node.labelKey, s.node.label);
          const description = nodeDescription(s.node);
          const toneStyle = { '--tone': s.node.tone } as React.CSSProperties;
          const isLeafSection = s.items.length === 0 && Boolean(s.node.route);
          const isEmptySection = s.items.length === 0 && !s.node.route;
          const activeLeaf = s.items.some((item) => item.path === activePath);
          return (
            <div key={s.path} className={styles.section} style={toneStyle}>
              {isEmptySection ? (
                <button type="button" className={styles.sectionTitle} disabled title={description}>
                  {title}
                </button>
              ) : isLeafSection ? (
                <button
                  type="button"
                  className={styles.sectionTitle}
                  data-active={activeLeaf || s.path === activePath}
                  title={description}
                  onClick={() => {
                    setSelected(s.path);
                    navigate({ to: `\${egenSpaBase}/${s.node.route}` });
                  }}
                >
                  {title}
                </button>
              ) : (
                <button
                  type="button"
                  className={styles.sectionTitle}
                  aria-expanded={open}
                  title={description}
                  onClick={() => {
                    if (!open) setManualOpen(s.path);
                  }}
                >
                  {title}
                </button>
              )}
              {!isLeafSection && !isEmptySection && (
                <AnimatePresence initial={false}>
                  {open && s.items.length > 0 && (
                    <motion.div
                      key="items"
                      className={styles.itemsMotion}
                      initial={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      animate={{
                        height: 'auto',
                        opacity: 1,
                        transition: reduceMotion ? { duration: 0.1 } : FOLD,
                      }}
                      exit={
                        reduceMotion
                          ? { opacity: 0, transition: { duration: 0.1 } }
                          : { height: 0, opacity: 0, transition: FOLD }
                      }
                    >
                      <Branches
                        rows={collectRows(s.items, 0, '', isExpanded)}
                        activePath={activePath}
                        reduceMotion={reduceMotion}
                        renderRow={renderRow(s)}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}

export default SectionNavPanel;
