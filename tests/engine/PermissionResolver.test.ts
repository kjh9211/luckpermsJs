import { describe, it, expect, beforeEach } from 'vitest';
import { PermissionResolver } from '../../src/engine/PermissionResolver.js';
import { MemoryStorage } from '../../src/storage/MemoryStorage.js';
import { NodeBuilder } from '../../src/builders/NodeBuilder.js';

function makeStorage() {
  return new MemoryStorage();
}

describe('PermissionResolver', () => {
  let storage: MemoryStorage;
  let resolver: PermissionResolver;

  beforeEach(() => {
    storage = makeStorage();
    resolver = new PermissionResolver(storage, { cacheTtl: 100 });
  });

  // ── Direct permission ─────────────────────────────────────────────────────

  it('returns true for a directly granted permission', async () => {
    await storage.saveUser({ id: 'u1', username: null, nodes: [NodeBuilder.permission('a.b').build()] });
    const r = await resolver.checkForUser('u1', 'a.b', {});
    expect(r.value).toBe(true);
    expect(r.node?.key).toBe('a.b');
  });

  it('returns false when permission not found', async () => {
    await storage.saveUser({ id: 'u1', username: null, nodes: [] });
    const r = await resolver.checkForUser('u1', 'a.b', {});
    expect(r.value).toBe(false);
    expect(r.node).toBeNull();
  });

  it('returns false for explicitly denied permission', async () => {
    await storage.saveUser({
      id: 'u1',
      username: null,
      nodes: [NodeBuilder.permission('a.b').negate().build()],
    });
    const r = await resolver.checkForUser('u1', 'a.b', {});
    expect(r.value).toBe(false);
  });

  // ── Wildcard ──────────────────────────────────────────────────────────────

  it('wildcard grants sub-permissions', async () => {
    await storage.saveUser({
      id: 'u1',
      username: null,
      nodes: [NodeBuilder.permission('dashboard.*').build()],
    });
    const r = await resolver.checkForUser('u1', 'dashboard.manage', {});
    expect(r.value).toBe(true);
  });

  it('specific deny overrides wildcard allow', async () => {
    await storage.saveUser({
      id: 'u1',
      username: null,
      nodes: [
        NodeBuilder.permission('dashboard.*').build(),
        NodeBuilder.permission('dashboard.delete').negate().build(),
      ],
    });
    expect((await resolver.checkForUser('u1', 'dashboard.manage', {})).value).toBe(true);
    expect((await resolver.checkForUser('u1', 'dashboard.delete', {})).value).toBe(false);
  });

  // ── Inheritance ───────────────────────────────────────────────────────────

  it('inherits permissions from a group', async () => {
    await storage.saveGroup({
      name: 'admin',
      displayName: null,
      weight: 0,
      nodes: [NodeBuilder.permission('admin.kick').build()],
    });
    await storage.saveUser({
      id: 'u1',
      username: null,
      nodes: [NodeBuilder.inheritance('admin').build()],
    });

    const r = await resolver.checkForUser('u1', 'admin.kick', {});
    expect(r.value).toBe(true);
    expect(r.trace).toContain('group:admin');
  });

  it('direct deny overrides inherited allow', async () => {
    await storage.saveGroup({
      name: 'admin',
      displayName: null,
      weight: 0,
      nodes: [NodeBuilder.permission('admin.ban').build()],
    });
    await storage.saveUser({
      id: 'u1',
      username: null,
      nodes: [
        NodeBuilder.inheritance('admin').build(),
        NodeBuilder.permission('admin.ban').negate().build(),
      ],
    });

    const r = await resolver.checkForUser('u1', 'admin.ban', {});
    expect(r.value).toBe(false);
  });

  it('multi-level inheritance', async () => {
    await storage.saveGroup({
      name: 'superadmin',
      displayName: null,
      weight: 0,
      nodes: [NodeBuilder.permission('server.stop').build()],
    });
    await storage.saveGroup({
      name: 'admin',
      displayName: null,
      weight: 0,
      nodes: [NodeBuilder.inheritance('superadmin').build()],
    });
    await storage.saveUser({
      id: 'u1',
      username: null,
      nodes: [NodeBuilder.inheritance('admin').build()],
    });

    const r = await resolver.checkForUser('u1', 'server.stop', {});
    expect(r.value).toBe(true);
    expect(r.trace).toContain('group:superadmin');
  });

  it('circular inheritance does not loop infinitely', async () => {
    await storage.saveGroup({
      name: 'a',
      displayName: null,
      weight: 0,
      nodes: [NodeBuilder.inheritance('b').build(), NodeBuilder.permission('perm.a').build()],
    });
    await storage.saveGroup({
      name: 'b',
      displayName: null,
      weight: 0,
      nodes: [NodeBuilder.inheritance('a').build(), NodeBuilder.permission('perm.b').build()],
    });
    await storage.saveUser({
      id: 'u1',
      username: null,
      nodes: [NodeBuilder.inheritance('a').build()],
    });

    const r = await resolver.checkForUser('u1', 'perm.b', {});
    expect(r.value).toBe(true);
  });

  // ── Expiry ────────────────────────────────────────────────────────────────

  it('expired nodes are ignored', async () => {
    const pastExpiry = Date.now() - 1000;
    await storage.saveUser({
      id: 'u1',
      username: null,
      nodes: [
        { key: 'temp.perm', type: 'permission', value: true, context: {}, expiry: pastExpiry },
      ],
    });

    const r = await resolver.checkForUser('u1', 'temp.perm', {});
    expect(r.value).toBe(false);
  });

  it('non-expired nodes are active', async () => {
    const futureExpiry = Date.now() + 60_000;
    await storage.saveUser({
      id: 'u1',
      username: null,
      nodes: [
        { key: 'temp.perm', type: 'permission', value: true, context: {}, expiry: futureExpiry },
      ],
    });

    const r = await resolver.checkForUser('u1', 'temp.perm', {});
    expect(r.value).toBe(true);
  });

  // ── Context ───────────────────────────────────────────────────────────────

  it('context-scoped node only matches in correct context', async () => {
    await storage.saveUser({
      id: 'u1',
      username: null,
      nodes: [
        NodeBuilder.permission('fly').context({ world: ['creative'] }).build(),
      ],
    });

    expect((await resolver.checkForUser('u1', 'fly', { world: ['creative'] })).value).toBe(true);
    expect((await resolver.checkForUser('u1', 'fly', { world: ['survival'] })).value).toBe(false);
    expect((await resolver.checkForUser('u1', 'fly', {})).value).toBe(false);
  });

  // ── Non-existent user ─────────────────────────────────────────────────────

  it('returns false for unknown user', async () => {
    const r = await resolver.checkForUser('nobody', 'any.perm', {});
    expect(r.value).toBe(false);
  });
});
