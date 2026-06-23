import type { Context } from '../models/Node.js';

export class ContextMatcher {
  /**
   * Returns true if a node with `nodeContext` is applicable under `queryContext`.
   *
   * - Empty nodeContext = global node → always matches.
   * - For each key in nodeContext, the query must supply at least one matching value.
   *   A node value of '*' is a wildcard that matches any query value for that key.
   */
  static matches(nodeContext: Context, queryContext: Context): boolean {
    const keys = Object.keys(nodeContext);
    if (keys.length === 0) return true;

    for (const key of keys) {
      const nodeValues = nodeContext[key];
      const queryValues = queryContext[key];
      if (!queryValues || queryValues.length === 0) return false;
      const hasMatch = nodeValues.some(v => v === '*' || queryValues.includes(v));
      if (!hasMatch) return false;
    }
    return true;
  }
}
