import { describe, expect, it } from 'vitest';
import routes from './routes.json';

interface Node {
  route?: string;
  children?: Node[];
}

const leaves = (nodes: Node[]): string[] =>
  nodes.flatMap((node) => [...(node.route ? [node.route] : []), ...leaves(node.children ?? [])]);

describe('navigation RH', () => {
  // L’arbre du panneau et les entrées de la barre sont déclarés deux fois.
  it('l’arbre et les entrées de menu mènent aux mêmes pages', () => {
    const [rail, ...entries] = routes.extensions;
    const tree = leaves((rail.meta as unknown as { navTree: Node[] }).navTree);
    const menu = entries.map((entry) => (entry.meta as { route: string }).route);
    expect([...tree].sort()).toEqual([...menu].sort());
  });
});
