import type { StorageAdapter } from '../storage/StorageAdapter.js';
import type { Track } from '../models/Track.js';
import { TrackNotFoundError } from '../errors/LuckPermsError.js';

export class TrackManager {
  constructor(private readonly storage: StorageAdapter) {}

  async createTrack(name: string, groups: string[] = []): Promise<Track> {
    const track: Track = { name, groups };
    await this.storage.saveTrack(track);
    return track;
  }

  async getTrack(name: string): Promise<Track | null> {
    return this.storage.getTrack(name);
  }

  async deleteTrack(name: string): Promise<void> {
    await this.storage.deleteTrack(name);
  }

  async getAllTracks(): Promise<Track[]> {
    const names = await this.storage.getAllTrackNames();
    const tracks = await Promise.all(names.map(n => this.storage.getTrack(n)));
    return tracks.filter((t): t is Track => t !== null);
  }

  async updateGroups(name: string, groups: string[]): Promise<void> {
    const track = await this.require(name);
    track.groups = groups;
    await this.storage.saveTrack(track);
  }

  async appendGroup(name: string, groupName: string): Promise<void> {
    const track = await this.require(name);
    if (!track.groups.includes(groupName)) {
      track.groups.push(groupName);
      await this.storage.saveTrack(track);
    }
  }

  async removeGroup(name: string, groupName: string): Promise<void> {
    const track = await this.require(name);
    track.groups = track.groups.filter(g => g !== groupName);
    await this.storage.saveTrack(track);
  }

  private async require(name: string): Promise<Track> {
    const track = await this.storage.getTrack(name);
    if (!track) throw new TrackNotFoundError(name);
    return track;
  }
}
