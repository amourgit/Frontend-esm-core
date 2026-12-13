import { describe, expect, it } from 'vitest';
import defaultComposition from '../../../default-composition.json';
import { applyCommand, type Command, type CommandContext } from './commands';
import { emptyComposition, isSize, isSizeList, mergeLayers, sanitize } from './model';
import { buildTree, flatten, type TreeNode } from './tree';

const items = [
  { id: 'logo', level: 'top', order: 0 },
  { id: 'search', level: 'top', order: 10 },
  { id: 'tool', level: 'tools', order: 0 },
];
const levels = ['top', 'tools'];

function harness() {
  let n = 0;
  const context: CommandContext = {
    base: emptyComposition(),
    user: emptyComposition(),
    items,
    levels,
    newId: () => `r${++n}`,
  };
  const run = (command: Command) => {
    const result = applyCommand(command, context);
    if (result.ok) context.user = result.user;
    return result;
  };
  const tree = () => buildTree(mergeLayers(context.base, context.user), levels, items);
  return { run, tree, context };
}
const shape = (nodes: TreeNode[]): unknown[] =>
  nodes.map((n) => (n.kind === 'item' ? n.id : [n.id, ...shape(n.children)]));
const itemIds = (nodes: TreeNode[]) =>
  flatten(nodes)
    .filter(({ node }) => node.kind === 'item')
    .map(({ node }) => node.id)
    .sort();

describe('composition de la TopBar', () => {
  it('toutes les options arrivent dans la région par défaut de leur niveau proposé', () => {
    expect(shape(harness().tree())).toEqual([
      ['top', ['default-top', 'logo', 'search']],
      ['tools', ['default-tools', 'tool']],
    ]);
  });

  it('les régions s’imbriquent sans limite et les options changent de niveau', () => {
    const { run, tree } = harness();
    run({ type: 'createRegion', parent: '@tools' });
    run({ type: 'createRegion', parent: 'r1' });
    run({ type: 'createRegion', parent: 'r2' });
    run({ type: 'move', kind: 'item', id: 'logo', parent: 'r3' });
    expect(shape(tree())[1]).toEqual(['tools', ['r1', ['r2', ['r3', 'logo']]], ['default-tools', 'tool']]);
  });

  it('interdit de placer une région dans elle-même ou ses descendants', () => {
    const { run } = harness();
    run({ type: 'createRegion', parent: '@top' });
    run({ type: 'createRegion', parent: 'r1' });
    expect(run({ type: 'move', kind: 'region', id: 'r1', parent: 'r2' })).toEqual({ ok: false, error: 'CYCLE' });
  });

  it('encapsuler puis retirer une région ne perd aucune option', () => {
    const { run, tree } = harness();
    run({ type: 'wrap', kind: 'item', id: 'search' });
    expect(shape(tree())[0]).toEqual(['top', ['default-top', 'logo', ['r1', 'search']]]);
    run({ type: 'removeRegion', id: 'r1' });
    run({ type: 'removeRegion', id: 'default-top' });
    expect(itemIds(tree())).toEqual(['logo', 'search', 'tool']);
  });

  it.each(['three', 'split', 'equal', 'thirds', 'center', 'stack'])(
    'le modèle « %s » garde toutes les options',
    (template) => {
      const { run, tree } = harness();
      run({ type: 'applyTemplate', level: 'top', template });
      run({ type: 'applyTemplate', level: 'top', template });
      expect(itemIds(tree())).toEqual(['logo', 'search', 'tool']);
    },
  );

  it('crée, ordonne et supprime un niveau : ses options reviennent à leur niveau proposé', () => {
    const { run, context } = harness();
    run({ type: 'createLevel', id: 'extra' });
    expect(context.user.levelOrder).toEqual(['top', 'tools', 'extra']);
    context.levels = ['top', 'tools', 'extra'];
    run({ type: 'move', kind: 'item', id: 'logo', parent: '@extra' });
    run({ type: 'removeLevel', id: 'extra' });
    expect(context.user.items.logo.parent).toBeUndefined();
    expect(context.user.levels.extra).toBeUndefined();
  });

  it('valide les valeurs et `null` rend la valeur d’origine', () => {
    const { run, context } = harness();
    expect(run({ type: 'update', kind: 'level', id: 'top', patch: { width: '12' } }).ok).toBe(false);
    run({ type: 'update', kind: 'level', id: 'top', patch: { width: '80%' } });
    run({ type: 'update', kind: 'level', id: 'top', patch: { width: null } });
    expect(context.user.levels.top).toEqual({});
  });

  it('accepte les unités CSS et refuse l’injection', () => {
    for (const v of [
      '0',
      '12px',
      '1.5rem',
      '40%',
      '20vw',
      '3ch',
      '50cqw',
      'auto',
      'fit-content',
      'calc(100% - 2rem)',
      'clamp(1rem, 2vw, 3rem)',
    ])
      expect(isSize(v)).toBe(true);
    for (const v of ['12', 'abc', '1px; color: red', 'url(x)']) expect(isSize(v)).toBe(false);
    expect(isSizeList('0 calc(1rem + 2px) 0 auto')).toBe(true);
  });

  it('ignore tout ce qui est invalide dans un document externe', () => {
    const doc = sanitize(
      JSON.parse('{"regions":{"__proto__":{"parent":"@top"},"a":{"parent":"@top","width":"x","gap":"1px"}}}'),
    );
    expect(doc.regions).toEqual({ a: { parent: '@top', gap: '1px' } });
    expect(sanitize(defaultComposition)).toEqual({ ...defaultComposition, levelOrder: undefined });
  });

  it('retirer la région par défaut ne fait jamais disparaître une option arrivée ensuite', () => {
    const { run, context } = harness();
    run({ type: 'removeRegion', id: 'default-top' });
    const later = [...items, { id: 'nouvelle', level: 'top', order: 99 }];
    expect(itemIds(buildTree(mergeLayers(context.base, context.user), levels, later))).toContain('nouvelle');
  });

  it('un import invalide est refusé et un import valide est assaini', () => {
    const { run, context } = harness();
    expect(run({ type: 'import', composition: {} as never })).toEqual({ ok: false, error: 'INVALID_IMPORT' });
    run({ type: 'import', composition: { levels: { top: { width: 'n’importe', gap: '1px' } } } as never });
    expect(context.user.levels.top).toEqual({ gap: '1px' });
  });

  it('réunit plusieurs éléments de parents différents en une seule région, sans perte', () => {
    const { run, tree } = harness();
    run({
      type: 'gather',
      nodes: [
        { kind: 'item', id: 'tool' },
        { kind: 'item', id: 'logo' },
      ],
    });
    const group = flatten(tree()).find(({ node }) => node.id === 'r1')!.node;
    expect(group.children.map((c) => c.id)).toEqual(['logo', 'tool']);
    expect(itemIds(tree())).toEqual(['logo', 'search', 'tool']);
  });

  it('réordonner les niveaux conserve la place d’un niveau masqué', () => {
    const { run, context } = harness();
    run({ type: 'reorderLevels', order: ['a', 'b', 'c'] });
    run({ type: 'reorderLevels', order: ['c', 'a'] });
    expect(context.user.levelOrder).toEqual(['c', 'a', 'b']);
  });
});
