import type { StorageAdapter } from './StorageAdapter.js';
import type { User } from '../models/User.js';
import type { Group } from '../models/Group.js';
import type { Track } from '../models/Track.js';

export class MemoryStorage implements StorageAdapter {
  private users = new Map<string, User>();
  private groups = new Map<string, Group>();
  private tracks = new Map<string, Track>();

  async getUser(id: string): Promise<User | null> {
    const u = this.users.get(id);
    return u ? { ...u, nodes: [...u.nodes] } : null;
  }

  async saveUser(user: User): Promise<void> {
    this.users.set(user.id, { ...user, nodes: [...user.nodes] });
  }

  async deleteUser(id: string): Promise<void> {
    this.users.delete(id);
  }

  async getAllUserIds(): Promise<string[]> {
    return Array.from(this.users.keys());
  }

  async getGroup(name: string): Promise<Group | null> {
    const g = this.groups.get(name);
    return g ? { ...g, nodes: [...g.nodes] } : null;
  }

  async saveGroup(group: Group): Promise<void> {
    this.groups.set(group.name, { ...group, nodes: [...group.nodes] });
  }

  async deleteGroup(name: string): Promise<void> {
    this.groups.delete(name);
  }

  async getAllGroupNames(): Promise<string[]> {
    return Array.from(this.groups.keys());
  }

  async getTrack(name: string): Promise<Track | null> {
    const t = this.tracks.get(name);
    return t ? { ...t, groups: [...t.groups] } : null;
  }

  async saveTrack(track: Track): Promise<void> {
    this.tracks.set(track.name, { ...track, groups: [...track.groups] });
  }

  async deleteTrack(name: string): Promise<void> {
    this.tracks.delete(name);
  }

  async getAllTrackNames(): Promise<string[]> {
    return Array.from(this.tracks.keys());
  }

  clear(): void {
    this.users.clear();
    this.groups.clear();
    this.tracks.clear();
  }
}
