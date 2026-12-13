import {
  type Composition,
  implicitRegionId,
  isLevelRef,
  isSafeId,
  levelRef,
  mergeLayers,
  sanitize,
  type NodeSettings,
  VALIDATORS,
} from './model';
import { buildTree, type DiscoveredItem, findNode, flatten, levelOfRef, type TreeNode } from './tree';
import { TEMPLATES, type TemplateRegion } from './templates';
import { isLevelId } from '../regions';

// =============================================================================
//  Commandes (pures) : elles produisent la nouvelle couche UTILISATEUR. Aucune ne supprime une option.
// =============================================================================

export type Kind = 'level' | 'region' | 'item';

export type Command =
  /** Une valeur `null` retire la clé (retour à la couche inférieure). */
  | { type: 'update'; kind: Kind; id: string; patch: Record<string, unknown> }
  | { type: 'move'; kind: 'region' | 'item'; id: string; parent: string; index?: number }
  | { type: 'createRegion'; parent: string; settings?: NodeSettings }
  | { type: 'wrap'; kind: 'region' | 'item'; id: string }
  /** Réunit plusieurs éléments dans une nouvelle région, à la place du premier. */
  | { type: 'gather'; nodes: Array<{ kind: 'region' | 'item'; id: string }> }
  /** Retire la région ; son contenu remonte à sa place dans le parent. */
  | { type: 'removeRegion'; id: string }
  | { type: 'duplicateRegion'; id: string }
  | { type: 'createLevel'; id: string }
  | { type: 'removeLevel'; id: string }
  | { type: 'reorderLevels'; order: string[] }
  | { type: 'applyTemplate'; level?: string; region?: string; template: string }
  | { type: 'reset'; kind?: Kind; id?: string }
  | { type: 'import'; composition: Composition };

export interface CommandContext {
  base: Composition;
  user: Composition;
  items: readonly DiscoveredItem[];
  levels: readonly string[];
  newId?: () => string;
}

export type CommandResult = { ok: true; user: Composition } | { ok: false; error: string };

const randomId = () => `r-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
const clone = (c: Composition): Composition => JSON.parse(JSON.stringify(c)) as Composition;

export function applyCommand(command: Command, context: CommandContext): CommandResult {
  const { base, items, levels, newId = randomId } = context;
  const user = clone(context.user);
  const doc = () => mergeLayers(base, user);
  const tree = () => buildTree(doc(), levels, items);
  const fail = (error: string): CommandResult => ({ ok: false, error });
  const done: () => CommandResult = () => ({ ok: true, user });

  const setRegion = (id: string, patch: object) => {
    const current = doc().regions[id] ?? { parent: '', order: 0 };
    user.regions[id] = { ...current, ...user.regions[id], ...patch };
  };
  const setItem = (id: string, patch: object) => (user.items[id] = { ...user.items[id], ...patch });

  /** La région implicite devient réelle dès qu'on agit sur elle ou autour d'elle. */
  const materialize = (ref: string) => {
    for (const level of levels) {
      if (ref === implicitRegionId(level) && (!doc().regions[ref] || doc().regions[ref].deleted))
        user.regions[ref] = { parent: levelRef(level), order: 1e6, grow: 1, deleted: false };
    }
  };
  const exists = (ref: string) => (isLevelRef(ref) ? isLevelId(ref.slice(1)) : levelOfRef(doc(), ref) !== null);

  const childrenAt = (ref: string): TreeNode[] => {
    const all = tree();
    if (isLevelRef(ref)) return all.find((l) => l.id === ref.slice(1))?.children ?? [];
    return findNode(all, 'region', ref)?.pop()?.children ?? [];
  };
  const parentRefOf = (kind: 'region' | 'item', id: string): string | null => {
    const path = findNode(tree(), kind, id);
    const parent = path?.[path.length - 2];
    return parent ? (parent.kind === 'level' ? levelRef(parent.id) : parent.id) : null;
  };
  /** Réécrit les rangs d'un conteneur dans l'ordre donné. */
  const renumber = (ref: string, ordered: Array<{ kind: TreeNode['kind']; id: string }>) => {
    ordered.forEach((node, i) => {
      const patch = { parent: ref, order: (i + 1) * 10 };
      if (node.kind === 'item') setItem(node.id, patch);
      else {
        materialize(node.id);
        setRegion(node.id, patch);
      }
    });
  };
  const insert = (ref: string, node: { kind: 'region' | 'item'; id: string }, index?: number) => {
    const others = childrenAt(ref).filter((c) => !(c.kind === node.kind && c.id === node.id));
    const at = index === undefined ? others.length : Math.max(0, Math.min(index, others.length));
    renumber(ref, [...others.slice(0, at), node, ...others.slice(at)]);
  };
  const createIn = (parent: string, settings: NodeSettings, order: number) => {
    const id = newId();
    user.regions[id] = { ...settings, parent, order };
    return id;
  };

  switch (command.type) {
    case 'update': {
      const { kind, id, patch } = command;
      if (!isSafeId(id)) return fail('INVALID_ID');
      const invalid = Object.entries(patch).find(([k, v]) => v !== null && !VALIDATORS[k]?.(v));
      if (invalid) return fail(`INVALID_VALUE:${invalid[0]}`);
      if (kind === 'region') materialize(id);
      const bucket = (kind === 'level' ? user.levels : kind === 'region' ? user.regions : user.items) as Record<
        string,
        Record<string, unknown>
      >;
      if (kind === 'region') setRegion(id, {});
      const next: Record<string, unknown> = { ...bucket[id], ...patch };
      Object.keys(next).forEach((k) => next[k] === null && delete next[k]);
      bucket[id] = next;
      return done();
    }
    case 'move': {
      const { kind, id, parent, index } = command;
      materialize(parent);
      if (!exists(parent)) return fail('NOT_FOUND');
      if (kind === 'region') {
        materialize(id);
        // Jamais dans elle-même ni dans un de ses descendants.
        for (let ref = parent; !isLevelRef(ref); ref = doc().regions[ref].parent) if (ref === id) return fail('CYCLE');
      }
      insert(parent, { kind, id }, index);
      return done();
    }
    case 'createRegion': {
      materialize(command.parent);
      if (!exists(command.parent)) return fail('NOT_FOUND');
      const siblings = childrenAt(command.parent);
      const last = Math.max(0, ...siblings.map((s) => s.order).filter((o) => o < 1e6));
      createIn(command.parent, command.settings ?? {}, last + 10);
      return done();
    }
    case 'wrap': {
      materialize(command.id);
      const parent = parentRefOf(command.kind, command.id);
      if (!parent) return fail('NOT_FOUND');
      materialize(parent);
      const siblings = childrenAt(parent);
      const at = siblings.findIndex((c) => c.kind === command.kind && c.id === command.id);
      const wrapper = createIn(parent, {}, 0);
      renumber(parent, [
        ...siblings.slice(0, at),
        { kind: 'region' as const, id: wrapper },
        ...siblings.slice(at + 1).filter((c) => c.id !== wrapper),
      ]);
      renumber(wrapper, [{ kind: command.kind, id: command.id }]);
      return done();
    }
    case 'gather': {
      const current = tree();
      const picked = command.nodes.map((n) => `${n.kind}:${n.id}`);
      // Ordre affiché ; un élément déjà contenu dans une région sélectionnée la suit.
      const roots = flatten(current)
        .map(({ node }) => node)
        .filter((n): n is TreeNode & { kind: 'region' | 'item' } => picked.includes(`${n.kind}:${n.id}`))
        .filter((n) =>
          findNode(current, n.kind, n.id)!
            .slice(0, -1)
            .every((ancestor) => !picked.includes(`${ancestor.kind}:${ancestor.id}`)),
        );
      if (!roots.length) return fail('NOT_FOUND');
      let wrapper = '';
      const first = applyCommand(
        { type: 'wrap', kind: roots[0].kind, id: roots[0].id },
        { ...context, user, newId: () => (wrapper = newId()) },
      );
      if (first.ok === false) return first;
      let next = first.user;
      for (const node of roots.slice(1)) {
        const moved = applyCommand(
          { type: 'move', kind: node.kind, id: node.id, parent: wrapper },
          { ...context, user: next },
        );
        if (moved.ok === false) return moved;
        next = moved.user;
      }
      return { ok: true, user: next };
    }
    case 'removeRegion': {
      materialize(command.id);
      const parent = parentRefOf('region', command.id);
      if (!parent) return fail('NOT_FOUND');
      const mine = childrenAt(command.id);
      const siblings = childrenAt(parent);
      const at = siblings.findIndex((c) => c.kind === 'region' && c.id === command.id);
      setRegion(command.id, { deleted: true });
      renumber(parent, [...siblings.slice(0, at), ...mine, ...siblings.slice(at + 1)]);
      return done();
    }
    case 'duplicateRegion': {
      materialize(command.id);
      const path = findNode(tree(), 'region', command.id);
      const parent = parentRefOf('region', command.id);
      if (!path || !parent) return fail('NOT_FOUND');
      // Structure et réglages seulement : une option existe en un seul exemplaire.
      const copy = (node: TreeNode, into: string, order: number): string => {
        const { parent: _p, order: _o, ...settings } = doc().regions[node.id] ?? { parent: '', order: 0 };
        const id = createIn(into, settings, order);
        node.children.filter((c) => c.kind === 'region').forEach((c) => copy(c, id, c.order));
        return id;
      };
      const siblings = childrenAt(parent);
      const at = siblings.findIndex((c) => c.id === command.id);
      const id = copy(path[path.length - 1], parent, 0);
      insert(parent, { kind: 'region', id }, at + 1);
      return done();
    }
    case 'createLevel': {
      if (!isLevelId(command.id)) return fail('INVALID_ID');
      if (levels.includes(command.id)) return fail('DUPLICATE_ID');
      user.levels[command.id] = { ...user.levels[command.id], custom: true, minHeight: '2.5rem' };
      user.levelOrder = [...levels, command.id];
      return done();
    }
    case 'removeLevel': {
      // Le niveau redevient ce que déclarent les apps : ses options retournent à leur niveau proposé.
      const current = doc();
      for (const [id, item] of Object.entries(current.items))
        if (item.parent && levelOfRef(current, item.parent) === command.id) delete user.items[id]?.parent;
      for (const [id, region] of Object.entries(current.regions))
        if (levelOfRef(current, region.parent) === command.id) setRegion(id, { deleted: true });
      delete user.levels[command.id];
      user.levelOrder = (user.levelOrder ?? [...levels]).filter((l) => l !== command.id);
      return done();
    }
    case 'reorderLevels': {
      const order = command.order.filter(isLevelId);
      // Un niveau masqué (absent de l'affichage) garde sa place, après son prédécesseur.
      const previous = user.levelOrder ?? base.levelOrder ?? [];
      previous.forEach((level, i) => {
        if (!order.includes(level)) order.splice(order.indexOf(previous[i - 1]) + 1, 0, level);
      });
      user.levelOrder = order;
      return done();
    }
    case 'applyTemplate': {
      const template = TEMPLATES.find((t) => t.id === command.template);
      if (!template || (!command.region && !command.level)) return fail('NOT_FOUND');
      if (command.region) materialize(command.region);
      const target = command.region ?? levelRef(command.level!);
      if (!exists(target)) return fail('NOT_FOUND');
      // Les options sont conservées, dans leur ordre, réparties sur les nouvelles régions.
      const existing = childrenAt(target);
      const kept = flatten(existing)
        .map(({ node }) => node)
        .filter((n) => n.kind === 'item');
      existing
        .flatMap((n) => flatten([n]))
        .filter(({ node }) => node.kind === 'region')
        .forEach(({ node }) => {
          materialize(node.id);
          setRegion(node.id, { deleted: true });
        });
      const create = (spec: TemplateRegion, parent: string, i: number): string => {
        const id = createIn(parent, spec.settings, (i + 1) * 10);
        spec.children?.forEach((c, j) => create(c, id, j));
        return id;
      };
      const created = template.regions.map((r, i) => create(r, target, i));
      kept.forEach((item, i) => {
        const slot = Math.min(created.length - 1, Math.floor((i * created.length) / kept.length));
        setItem(item.id, { parent: created[slot], order: (i + 1) * 10 });
      });
      if (command.region) setRegion(command.region, template.settings);
      else
        user.levels[command.level!] = {
          ...user.levels[command.level!],
          ...template.settings,
          defaultRegion: created[created.length - 1],
        };
      return done();
    }
    case 'reset': {
      if (!command.kind) return { ok: true, user: { levels: {}, regions: {}, items: {} } };
      const bucket = command.kind === 'level' ? user.levels : command.kind === 'region' ? user.regions : user.items;
      // Une région créée par l'utilisateur n'a pas d'état d'origine : seuls ses réglages sont remis à zéro.
      if (command.kind === 'region' && !base.regions[command.id!]) {
        const own = user.regions[command.id!];
        if (own) user.regions[command.id!] = { parent: own.parent, order: own.order };
      } else delete bucket[command.id!];
      return done();
    }
    case 'import': {
      const raw = command.composition as Partial<Composition> | null;
      if (!raw || typeof raw !== 'object' || !(raw.levels || raw.regions || raw.items)) return fail('INVALID_IMPORT');
      return { ok: true, user: sanitize(raw) };
    }
    default:
      return fail('UNKNOWN');
  }
}
