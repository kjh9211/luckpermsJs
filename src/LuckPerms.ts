import { MemoryStorage } from './storage/MemoryStorage.js';
import { PermissionResolver, type ResolverOptions } from './engine/PermissionResolver.js';
import { UserManager } from './managers/UserManager.js';
import { GroupManager } from './managers/GroupManager.js';
import { TrackManager } from './managers/TrackManager.js';
import type { StorageAdapter } from './storage/StorageAdapter.js';

export interface LuckPermsOptions {
  storage?: StorageAdapter;
  cache?: ResolverOptions;
}

export class LuckPerms {
  readonly users: UserManager;
  readonly groups: GroupManager;
  readonly tracks: TrackManager;

  constructor(options: LuckPermsOptions = {}) {
    const storage = options.storage ?? new MemoryStorage();
    const resolver = new PermissionResolver(storage, options.cache);

    this.users = new UserManager(storage, resolver);
    this.groups = new GroupManager(storage, resolver);
    this.tracks = new TrackManager(storage);
  }
}
