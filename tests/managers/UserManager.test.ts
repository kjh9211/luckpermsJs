import { describe, it, expect, beforeEach } from 'vitest';
import { LuckPerms } from '../../src/LuckPerms.js';
import { NodeBuilder } from '../../src/builders/NodeBuilder.js';
import { UserNotFoundError, PromotionError, DemotionError } from '../../src/errors/LuckPermsError.js';

describe('UserManager', () => {
  let lp: LuckPerms;

  beforeEach(() => {
    lp = new LuckPerms({ cache: { cacheTtl: 100 } });
  });

  it('creates and retrieves a user', async () => {
    const user = await lp.users.createUser('u1', 'alice');
    expect(user.id).toBe('u1');
    expect(user.username).toBe('alice');

    const found = await lp.users.getUser('u1');
    expect(found?.id).toBe('u1');
  });

  it('getOrCreateUser returns existing user', async () => {
    await lp.users.createUser('u1');
    const u = await lp.users.getOrCreateUser('u1', 'bob');
    expect(u.username).toBeNull();
  });

  it('deletes a user', async () => {
    await lp.users.createUser('u1');
    await lp.users.deleteUser('u1');
    expect(await lp.users.getUser('u1')).toBeNull();
  });

  it('addNode and getNodes', async () => {
    await lp.users.createUser('u1');
    await lp.users.addNode('u1', NodeBuilder.permission('perm.x').build());
    const nodes = await lp.users.getNodes('u1');
    expect(nodes.some(n => n.key === 'perm.x')).toBe(true);
  });

  it('removeNode', async () => {
    await lp.users.createUser('u1');
    await lp.users.addNode('u1', NodeBuilder.permission('perm.x').build());
    await lp.users.removeNode('u1', 'perm.x');
    const nodes = await lp.users.getNodes('u1');
    expect(nodes.some(n => n.key === 'perm.x')).toBe(false);
  });

  it('checkPermission returns correct value', async () => {
    await lp.users.createUser('u1');
    await lp.users.addNode('u1', NodeBuilder.permission('dashboard.view').build());
    expect((await lp.users.checkPermission('u1', 'dashboard.view')).value).toBe(true);
    expect((await lp.users.checkPermission('u1', 'dashboard.delete')).value).toBe(false);
  });

  it('getEffectiveNodes includes inherited group nodes', async () => {
    await lp.groups.createGroup('mod');
    await lp.groups.addNode('mod', NodeBuilder.permission('chat.mute').build());

    await lp.users.createUser('u1');
    await lp.users.addNode('u1', NodeBuilder.inheritance('mod').build());

    const nodes = await lp.users.getEffectiveNodes('u1');
    expect(nodes.some(n => n.key === 'chat.mute')).toBe(true);
  });

  it('getMetadata returns prefix and suffix from inherited group', async () => {
    await lp.groups.createGroup('vip');
    await lp.groups.addNode('vip', NodeBuilder.prefix(100, '[VIP]').build());
    await lp.groups.addNode('vip', NodeBuilder.suffix(50, ' ✦').build());

    await lp.users.createUser('u1');
    await lp.users.addNode('u1', NodeBuilder.inheritance('vip').build());

    const meta = await lp.users.getMetadata('u1');
    expect(meta.prefix).toBe('[VIP]');
    expect(meta.suffix).toBe(' ✦');
  });

  it('throws UserNotFoundError on unknown user', async () => {
    await expect(lp.users.addNode('ghost', NodeBuilder.permission('x').build())).rejects.toThrow(
      UserNotFoundError,
    );
  });

  // ── Track promotion/demotion ──────────────────────────────────────────────

  it('promotes user along a track', async () => {
    await lp.tracks.createTrack('staff', ['member', 'mod', 'admin']);
    await lp.groups.createGroup('member');
    await lp.groups.createGroup('mod');
    await lp.groups.createGroup('admin');

    await lp.users.createUser('u1');
    await lp.users.addNode('u1', NodeBuilder.inheritance('member').build());

    const next = await lp.users.promote('u1', 'staff');
    expect(next).toBe('mod');

    const nodes = await lp.users.getNodes('u1');
    expect(nodes.some(n => n.key === 'group.mod')).toBe(true);
    expect(nodes.some(n => n.key === 'group.member')).toBe(false);
  });

  it('demotes user along a track', async () => {
    await lp.tracks.createTrack('staff', ['member', 'mod', 'admin']);
    await lp.users.createUser('u1');
    await lp.users.addNode('u1', NodeBuilder.inheritance('admin').build());

    const prev = await lp.users.demote('u1', 'staff');
    expect(prev).toBe('mod');
  });

  it('throws PromotionError when already at top', async () => {
    await lp.tracks.createTrack('staff', ['member', 'admin']);
    await lp.users.createUser('u1');
    await lp.users.addNode('u1', NodeBuilder.inheritance('admin').build());

    await expect(lp.users.promote('u1', 'staff')).rejects.toThrow(PromotionError);
  });

  it('throws DemotionError when user not on track', async () => {
    await lp.tracks.createTrack('staff', ['member', 'admin']);
    await lp.users.createUser('u1');

    await expect(lp.users.demote('u1', 'staff')).rejects.toThrow(DemotionError);
  });
});
