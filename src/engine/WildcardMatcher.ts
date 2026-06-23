export class WildcardMatcher {
  /**
   * Returns true if `pattern` (a permission node key) matches `target` (the queried permission).
   *
   * Matching rules (LuckPerms-compatible):
   *   - Exact match: "a.b.c" matches "a.b.c"
   *   - Wildcard star: "*" matches any string
   *   - Trailing wildcard: "a.b.*" matches "a.b", "a.b.c", "a.b.c.d", ...
   */
  static matches(pattern: string, target: string): boolean {
    if (pattern === target) return true;
    if (pattern === '*') return true;
    if (pattern.endsWith('.*')) {
      const prefix = pattern.slice(0, -2);
      return target === prefix || target.startsWith(prefix + '.');
    }
    return false;
  }

  /**
   * Higher value = more specific.
   * Exact nodes beat wildcard nodes of the same depth.
   */
  static specificity(pattern: string): number {
    if (!pattern.includes('*')) {
      return pattern.split('.').length * 10 + 5;
    }
    if (pattern === '*') return 0;
    return pattern.split('.').length * 10;
  }
}
