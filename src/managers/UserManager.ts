import type { StorageAdapter } from '../storage/StorageAdapter.js';
import type { Node, Context } from '../models/Node.js';
import type { User } from '../models/User.js';
import type { PermissionCheckResult } from '../models/PermissionCheckResult.js';
import type { Metadata } from '../models/Metadata.js';
import type { PermissionResolver } from '../engine/PermissionResolver.js';
import {
  UserNotFoundError,
  TrackNotFoundError,
  PromotionError,
  DemotionError,
} from '../errors/LuckPermsError.js';

export class UserManager {
  constructor(
    private readonly storage: StorageAdapter,
    private readonly resolver: PermissionResolver,
  ) {}

  async createUser(id: string, username?: string): Promise<User> {
    const user: User = { id, username: username ?? null, nodes: [] };
    await this.storage.saveUser(user);
    return user;
  }

  async getUser(id: string): Promise<User | null> {
    return this.storage.getUser(id);
  }

  async getOrCreateUser(id: string, username?: string): Promise<User> {
    const existing = await this.storage.getUser(id);
    if (existing) return existing;
    return this.createUser(id, username);
  }

  async deleteUser(id: string): Promise<void> {
    await this.storage.deleteUser(id);
    await this.resolver.invalidateUser(id);
  }

  async getAllUserIds(): Promise<string[]> {
    return this.storage.getAllUserIds();
  }

  async addNode(id: string, node: Node): Promise<void> {
    const user = await this.require(id);
    user.nodes.push(node);
    await this.storage.saveUser(user);
    await this.resolver.invalidateUser(id);
  }

  async removeNode(id: string, nodeKey: string): Promise<void> {
    const user = await this.require(id);
    user.nodes = user.nodes.filter(n => n.key !== nodeKey);
    await this.storage.saveUser(user);
    await this.resolver.invalidateUser(id);
  }

  async setNodes(id: string, nodes: Node[]): Promise<void> {
    const user = await this.require(id);
    user.nodes = nodes;
    await this.storage.saveUser(user);
    await this.resolver.invalidateUser(id);
  }

  async getNodes(id: string): Promise<Node[]> {
    const user = await this.require(id);
    return user.nodes;
  }

  async checkPermission(
    id: string,
    permission: string,
    context: Context = {},
  ): Promise<PermissionCheckResult> {
    return this.resolver.checkForUser(id, permission, context);
  }

  async getEffectiveNodes(id: string, context: Context = {}): Promise<Node[]> {
    return this.resolver.getEffectiveNodesForUser(id, context);
  }

  async getMetadata(id: string, context: Context = {}): Promise<Metadata> {
    return this.resolver.getMetadataForUser(id, context);
  }

  async promote(id: string, trackName: string): Promise<string> {
    const user = await this.require(id);
    const track = await this.storage.getTrack(trackName);
    if (!track) throw new TrackNotFoundError(trackName);

    const currentGroups = this.extractGroupNames(user);
    const currentIndex = track.groups.findIndex(g => currentGroups.includes(g));
    const nextIndex = currentIndex + 1;

    if (nextIndex >= track.groups.length) {
      throw new PromotionError(id, trackName, 'already at the highest rank');
    }

    if (currentIndex >= 0) {
      user.nodes = user.nodes.filter(n => n.key !== `group.${track.groups[currentIndex]}`);
    }

    user.nodes.push({
      key: `group.${track.groups[nextIndex]}`,
      type: 'inheritance',
      value: true,
      context: {},
      expiry: null,
    });

    await this.storage.saveUser(user);
    await this.resolver.invalidateUser(id);
    return track.groups[nextIndex];
  }

  async demote(id: string, trackName: string): Promise<string> {
    const user = await this.require(id);
    const track = await this.storage.getTrack(trackName);
    if (!track) throw new TrackNotFoundError(trackName);

    const currentGroups = this.extractGroupNames(user);
    const currentIndex = track.groups.findIndex(g => currentGroups.includes(g));

    if (currentIndex < 0) {
      throw new DemotionError(id, trackName, 'user is not on this track');
    }
    if (currentIndex === 0) {
      throw new DemotionError(id, trackName, 'already at the lowest rank');
    }

    user.nodes = user.nodes.filter(n => n.key !== `group.${track.groups[currentIndex]}`);
    user.nodes.push({
      key: `group.${track.groups[currentIndex - 1]}`,
      type: 'inheritance',
      value: true,
      context: {},
      expiry: null,
    });

    await this.storage.saveUser(user);
    await this.resolver.invalidateUser(id);
    return track.groups[currentIndex - 1];
  }

  private async require(id: string): Promise<User> {
    const user = await this.storage.getUser(id);
    if (!user) throw new UserNotFoundError(id);
    return user;
  }

  private extractGroupNames(user: User): string[] {
    return user.nodes
      .filter(n => n.type === 'inheritance' && n.value === true)
      .map(n => (n.key.startsWith('group.') ? n.key.slice(6) : n.key));
  }
}
