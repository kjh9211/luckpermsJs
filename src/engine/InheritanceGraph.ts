import type { StorageAdapter } from '../storage/StorageAdapter.js';

export interface InheritanceEntry {
  groupName: string;
  depth: number;
}

export class InheritanceGraph {
  constructor(private readonly storage: StorageAdapter) {}

  /**
   * BFS traversal starting from `startGroups`, returning all reachable groups in
   * breadth-first order. Cycles are detected by the visited set — no infinite loops.
   */
  async resolveGroupOrder(startGroups: string[]): Promise<InheritanceEntry[]> {
    const result: InheritanceEntry[] = [];
    const visited = new Set<string>();
    const queue: Array<{ name: string; depth: number }> = startGroups.map(name => ({
      name,
      depth: 0,
    }));

    while (queue.length > 0) {
      const { name, depth } = queue.shift()!;
      if (visited.has(name)) continue;
      visited.add(name);

      const group = await this.storage.getGroup(name);
      if (!group) continue;

      result.push({ groupName: name, depth });

      const now = Date.now();
      const parents = group.nodes
        .filter(
          n =>
            n.type === 'inheritance' &&
            n.value === true &&
            (n.expiry === null || n.expiry > now),
        )
        .map(n => (n.key.startsWith('group.') ? n.key.slice(6) : n.key));

      for (const parent of parents) {
        if (!visited.has(parent)) {
          queue.push({ name: parent, depth: depth + 1 });
        }
      }
    }

    return result;
  }
}
