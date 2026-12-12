import { describe, expect, it } from 'vitest';
import { generateRunMap } from '../../src/systems/mapGen';

describe('map generation', () => {
  it('generates 8 layers starting at combat and ending at boss_altar with full reachability', () => {
    const nodes = generateRunMap(() => 0.42);
    expect(nodes.length).toBeGreaterThanOrEqual(14);

    const layer0 = nodes.filter((n) => n.layer === 0);
    expect(layer0).toHaveLength(1);
    expect(layer0[0].type).toBe('combat');

    const layer1 = nodes.filter((n) => n.layer === 1);
    expect(layer1.some((n) => n.type === 'rest' || n.type === 'event')).toBe(true);
    for (const n1 of layer1) {
      expect(layer0[0].nextIds).toContain(n1.id);
    }

    const layer7 = nodes.filter((n) => n.layer === 7);
    expect(layer7).toHaveLength(1);
    expect(layer7[0].type).toBe('boss');
    expect(layer7[0].roomTheme).toBe('boss_altar');

    // BFS reachability from n_0_0
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const visited = new Set<string>();
    const queue = [layer0[0].id];
    while (queue.length > 0) {
      const id = queue.shift()!;
      if (visited.has(id)) continue;
      visited.add(id);
      const node = byId.get(id)!;
      for (const nextId of node.nextIds) {
        queue.push(nextId);
      }
    }

    expect(visited.size).toBe(nodes.length);
    expect(visited.has(layer7[0].id)).toBe(true);
  });
});
