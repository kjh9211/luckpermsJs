import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import type { StorageAdapter } from './StorageAdapter.js';
import type { User } from '../models/User.js';
import type { Group } from '../models/Group.js';
import type { Track } from '../models/Track.js';

interface JsonState {
  users: Record<string, User>;
  groups: Record<string, Group>;
  tracks: Record<string, Track>;
}

export class JsonFileStorage implements StorageAdapter {
  private state: JsonState = { users: {}, groups: {}, tracks: {} };
  private loaded = false;

  constructor(private readonly filePath: string) {}

  private async load(): Promise<void> {
    if (this.loaded) return;
    if (existsSync(this.filePath)) {
      const raw = await readFile(this.filePath, 'utf-8');
      this.state = JSON.parse(raw) as JsonState;
    }
    this.loaded = true;
  }

  private async persist(): Promise<void> {
    await writeFile(this.filePath, JSON.stringify(this.state, null, 2), 'utf-8');
  }

  async getUser(id: string): Promise<User | null> {
    await this.load();
    return this.state.users[id] ?? null;
  }

  async saveUser(user: User): Promise<void> {
    await this.load();
    this.state.users[user.id] = user;
    await this.persist();
  }

  async deleteUser(id: string): Promise<void> {
    await this.load();
    delete this.state.users[id];
    await this.persist();
  }

  async getAllUserIds(): Promise<string[]> {
    await this.load();
    return Object.keys(this.state.users);
  }

  async getGroup(name: string): Promise<Group | null> {
    await this.load();
    return this.state.groups[name] ?? null;
  }

  async saveGroup(group: Group): Promise<void> {
    await this.load();
    this.state.groups[group.name] = group;
    await this.persist();
  }

  async deleteGroup(name: string): Promise<void> {
    await this.load();
    delete this.state.groups[name];
    await this.persist();
  }

  async getAllGroupNames(): Promise<string[]> {
    await this.load();
    return Object.keys(this.state.groups);
  }

  async getTrack(name: string): Promise<Track | null> {
    await this.load();
    return this.state.tracks[name] ?? null;
  }

  async saveTrack(track: Track): Promise<void> {
    await this.load();
    this.state.tracks[track.name] = track;
    await this.persist();
  }

  async deleteTrack(name: string): Promise<void> {
    await this.load();
    delete this.state.tracks[name];
    await this.persist();
  }

  async getAllTrackNames(): Promise<string[]> {
    await this.load();
    return Object.keys(this.state.tracks);
  }
}
