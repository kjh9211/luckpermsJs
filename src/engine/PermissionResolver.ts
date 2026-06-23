import { CacheStack, MemoryLayer } from 'layercache';
import type { StorageAdapter } from '../storage/StorageAdapter.js';
import type { Node, Context } from '../models/Node.js';
import type { PermissionCheckResult } from '../models/PermissionCheckResult.js';
import type { Metadata } from '../models/Metadata.js';
import { InheritanceGraph } from './InheritanceGraph.js';
import { WildcardMatcher } from './WildcardMatcher.js';
import { ContextMatcher } from './ContextMatcher.js';

export interface ResolverOptions {
  /** TTL for cached results in milliseconds. Default: 5 minutes. */
  cacheTtl?: number;
  /** Max entries in the in-memory cache layer. Default: 10_000. */
  cacheMaxSize?: number;
}

interface WeightedNode {
  node: Node;
  /** Lower index = higher priority (direct before inherited). */
  order: number;
}

export class PermissionResolver {
  private readonly cache: CacheStack;
  private readonly graph: InheritanceGraph;

  constructor(
    private readonly storage: StorageAdapter,
    options: ResolverOptions = {},
  ) {
    const ttl = options.cacheTtl ?? 5 * 60 * 1000;
    const maxSize = options.cacheMaxSize ?? 10_000;

    this.cache = new CacheStack([new MemoryLayer({ ttl, maxSize })]);
    this.graph = new InheritanceGraph(storage);
  }

  // ─── Public API ───────────────────────────────────────────────────────────

  async checkForUser(
    userId: string,
    permission: string,
    context: Context,
  ): Promise<PermissionCheckResult> {
    const groupNames = await this.getUserGroupChain(userId);
    const tags = [`user:${userId}`, ...groupNames.map(g => `group:${g}`)];
    const ctxKey = stableKey(context);
    const cacheKey = `perm:user:${userId}:${permission}:${ctxKey}`;

    const cached = await this.cache.get<PermissionCheckResult>(
      cacheKey,
      () => this.resolveForUser(userId, permission, context),
      { tags },
    );

    return cached ?? notFound([`user:${userId}`]);
  }

  async checkForGroup(
    groupName: string,
    permission: string,
    context: Context,
  ): Promise<PermissionCheckResult> {
    const groupChain = await this.graph.resolveGroupOrder([groupName]);
    const tags = groupChain.map(e => `group:${e.groupName}`);
    const ctxKey = stableKey(context);
    const cacheKey = `perm:group:${groupName}:${permission}:${ctxKey}`;

    const cached = await this.cache.get<PermissionCheckResult>(
      cacheKey,
      () => this.resolveForGroup(groupName, permission, context),
      { tags },
    );

    return cached ?? notFound(tags);
  }

  async getEffectiveNodesForUser(userId: string, context: Context): Promise<Node[]> {
    const all = await this.collectForUser(userId);
    const now = Date.now();
    return all
      .filter(
        ({ node }) =>
          (node.expiry === null || node.expiry > now) &&
          ContextMatcher.matches(node.context, context),
      )
      .map(({ node }) => node);
  }

  async getMetadataForUser(userId: string, context: Context): Promise<Metadata> {
    const nodes = await this.getEffectiveNodesForUser(userId, context);
    return extractMetadata(nodes);
  }

  async invalidateUser(userId: string): Promise<void> {
    await this.cache.invalidateByTag(`user:${userId}`);
  }

  async invalidateGroup(groupName: string): Promise<void> {
    await this.cache.invalidateByTag(`group:${groupName}`);
  }

  // ─── Private helpers ──────────────────────────────────────────────────────

  private async getUserGroupChain(userId: string): Promise<string[]> {
    const cacheKey = `groups:user:${userId}`;
    const chain = await this.cache.get<string[]>(
      cacheKey,
      async () => {
        const user = await this.storage.getUser(userId);
        if (!user) return [];
        const startGroups = user.nodes
          .filter(n => n.type === 'inheritance' && n.value === true)
          .map(n => (n.key.startsWith('group.') ? n.key.slice(6) : n.key));
        const entries = await this.graph.resolveGroupOrder(startGroups);
        return entries.map(e => e.groupName);
      },
      { tags: [`user:${userId}`] },
    );
    return chain ?? [];
  }

  private async collectForUser(userId: string): Promise<WeightedNode[]> {
    const user = await this.storage.getUser(userId);
    if (!user) return [];

    const result: WeightedNode[] = [];
    let order = 0;

    for (const node of user.nodes) {
      result.push({ node, order: order++ });
    }

    const startGroups = user.nodes
      .filter(n => n.type === 'inheritance' && n.value === true)
      .map(n => (n.key.startsWith('group.') ? n.key.slice(6) : n.key));

    const groupEntries = await this.graph.resolveGroupOrder(startGroups);

    for (const { groupName } of groupEntries) {
      const group = await this.storage.getGroup(groupName);
      if (!group) continue;
      for (const node of group.nodes) {
        if (node.type !== 'inheritance') {
          result.push({ node, order: order++ });
        }
      }
    }

    return result;
  }

  private async resolveForUser(
    userId: string,
    permission: string,
    context: Context,
  ): Promise<PermissionCheckResult> {
    const groupNames = await this.getUserGroupChain(userId);
    const trace = [`user:${userId}`, ...groupNames.map(g => `group:${g}`)];
    const all = await this.collectForUser(userId);
    return resolve(all, permission, context, trace);
  }

  private async resolveForGroup(
    groupName: string,
    permission: string,
    context: Context,
  ): Promise<PermissionCheckResult> {
    const groupEntries = await this.graph.resolveGroupOrder([groupName]);
    const trace = groupEntries.map(e => `group:${e.groupName}`);

    const all: WeightedNode[] = [];
    let order = 0;

    for (const { groupName: gName } of groupEntries) {
      const group = await this.storage.getGroup(gName);
      if (!group) continue;
      for (const node of group.nodes) {
        if (node.type !== 'inheritance') {
          all.push({ node, order: order++ });
        }
      }
    }

    return resolve(all, permission, context, trace);
  }
}

// ─── Pure helpers ─────────────────────────────────────────────────────────────

function resolve(
  nodes: WeightedNode[],
  permission: string,
  context: Context,
  trace: string[],
): PermissionCheckResult {
  const now = Date.now();

  const candidates = nodes.filter(
    ({ node }) =>
      node.type === 'permission' &&
      (node.expiry === null || node.expiry > now) &&
      ContextMatcher.matches(node.context, context) &&
      WildcardMatcher.matches(node.key, permission),
  );

  if (candidates.length === 0) {
    return { value: false, node: null, trace };
  }

  candidates.sort((a, b) => {
    const specDiff =
      WildcardMatcher.specificity(b.node.key) - WildcardMatcher.specificity(a.node.key);
    if (specDiff !== 0) return specDiff;
    // Same specificity: deny wins over allow
    if (!a.node.value && b.node.value) return -1;
    if (a.node.value && !b.node.value) return 1;
    // Same specificity, same value: higher-priority (lower order) wins
    return a.order - b.order;
  });

  const best = candidates[0];
  return { value: best.node.value, node: best.node, trace };
}

function extractMetadata(nodes: Node[]): Metadata {
  const meta: Metadata = { prefix: null, suffix: null, weight: null, meta: {} };
  let topPrefix = -1;
  let topSuffix = -1;

  for (const node of nodes) {
    if (!node.value) continue;

    if (node.type === 'prefix') {
      const parts = node.key.split('.');
      if (parts.length >= 3) {
        const priority = parseInt(parts[1], 10);
        if (!isNaN(priority) && priority > topPrefix) {
          topPrefix = priority;
          meta.prefix = parts.slice(2).join('.');
        }
      }
    } else if (node.type === 'suffix') {
      const parts = node.key.split('.');
      if (parts.length >= 3) {
        const priority = parseInt(parts[1], 10);
        if (!isNaN(priority) && priority > topSuffix) {
          topSuffix = priority;
          meta.suffix = parts.slice(2).join('.');
        }
      }
    } else if (node.type === 'weight') {
      const parts = node.key.split('.');
      if (parts.length >= 2) {
        const w = parseInt(parts[1], 10);
        if (!isNaN(w)) meta.weight = w;
      }
    } else if (node.type === 'meta') {
      const parts = node.key.split('.');
      if (parts.length >= 3) {
        meta.meta[parts[1]] = parts.slice(2).join('.');
      }
    }
  }

  return meta;
}

function stableKey(ctx: Context): string {
  const sorted = Object.keys(ctx)
    .sort()
    .map(k => `${k}=${[...ctx[k]].sort().join(',')}`)
    .join(';');
  return sorted || '_';
}

function notFound(trace: string[]): PermissionCheckResult {
  return { value: false, node: null, trace };
}
