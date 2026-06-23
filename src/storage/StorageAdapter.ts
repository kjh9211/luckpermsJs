import type { User } from '../models/User.js';
import type { Group } from '../models/Group.js';
import type { Track } from '../models/Track.js';

export interface StorageAdapter {
  getUser(id: string): Promise<User | null>;
  saveUser(user: User): Promise<void>;
  deleteUser(id: string): Promise<void>;
  getAllUserIds(): Promise<string[]>;

  getGroup(name: string): Promise<Group | null>;
  saveGroup(group: Group): Promise<void>;
  deleteGroup(name: string): Promise<void>;
  getAllGroupNames(): Promise<string[]>;

  getTrack(name: string): Promise<Track | null>;
  saveTrack(track: Track): Promise<void>;
  deleteTrack(name: string): Promise<void>;
  getAllTrackNames(): Promise<string[]>;
}
