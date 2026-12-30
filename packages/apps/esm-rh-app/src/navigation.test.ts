import { describe, expect, it } from 'vitest';
import routes from './routes.json';

interface Node {
  route?: string;
  children?: Node[];
}

const leaves = (nodes: Node[]): string[] =>
  nodes.flatMap((node) => [...(node.route ? [node.route] : []), ...leaves(node.children ?? [])]);

describe('navigation RH', () => {
  // L’arbre peut aller plus loin (sous-pages) ; la barre ne doit jamais mener hors de l’arbre.
  it('chaque entrée de menu existe dans l’arbre', () => {
    const [rail, ...entries] = routes.extensions;
    const tree = leaves((rail.meta as unknown as { navTree: Node[] }).navTree);
    const menu = entries.map((entry) => (entry.meta as { route: string }).route);
    expect(menu.filter((route) => !tree.includes(route))).toEqual([]);
  });
});
