import type { StorageAdapter } from '../storage/StorageAdapter.js';
import type { Node, Context } from '../models/Node.js';
import type { Group } from '../models/Group.js';
import type { PermissionCheckResult } from '../models/PermissionCheckResult.js';
import type { PermissionResolver } from '../engine/PermissionResolver.js';
import { GroupNotFoundError } from '../errors/LuckPermsError.js';

export class GroupManager {
  constructor(
    private readonly storage: StorageAdapter,
    private readonly resolver: PermissionResolver,
  ) {}

  async createGroup(name: string): Promise<Group> {
    const group: Group = { name, displayName: null, weight: 0, nodes: [] };
    await this.storage.saveGroup(group);
    return group;
  }

  async getGroup(name: string): Promise<Group | null> {
    return this.storage.getGroup(name);
  }

  async deleteGroup(name: string): Promise<void> {
    await this.storage.deleteGroup(name);
    await this.resolver.invalidateGroup(name);
  }

  async getAllGroups(): Promise<Group[]> {
    const names = await this.storage.getAllGroupNames();
    const groups = await Promise.all(names.map(n => this.storage.getGroup(n)));
    return groups.filter((g): g is Group => g !== null);
  }

  async addNode(name: string, node: Node): Promise<void> {
    const group = await this.require(name);
    group.nodes.push(node);
    await this.storage.saveGroup(group);
    await this.resolver.invalidateGroup(name);
  }

  async removeNode(name: string, nodeKey: string): Promise<void> {
    const group = await this.require(name);
    group.nodes = group.nodes.filter(n => n.key !== nodeKey);
    await this.storage.saveGroup(group);
    await this.resolver.invalidateGroup(name);
  }

  async setNodes(name: string, nodes: Node[]): Promise<void> {
    const group = await this.require(name);
    group.nodes = nodes;
    await this.storage.saveGroup(group);
    await this.resolver.invalidateGroup(name);
  }

  async getNodes(name: string): Promise<Node[]> {
    const group = await this.require(name);
    return group.nodes;
  }

  async checkPermission(
    name: string,
    permission: string,
    context: Context = {},
  ): Promise<PermissionCheckResult> {
    return this.resolver.checkForGroup(name, permission, context);
  }

  async setWeight(name: string, weight: number): Promise<void> {
    const group = await this.require(name);
    group.weight = weight;
    await this.storage.saveGroup(group);
  }

  async setDisplayName(name: string, displayName: string | null): Promise<void> {
    const group = await this.require(name);
    group.displayName = displayName;
    await this.storage.saveGroup(group);
  }

  private async require(name: string): Promise<Group> {
    const group = await this.storage.getGroup(name);
    if (!group) throw new GroupNotFoundError(name);
    return group;
  }
}
