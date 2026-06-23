export class LuckPermsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LuckPermsError';
  }
}

export class UserNotFoundError extends LuckPermsError {
  constructor(id: string) {
    super(`User not found: ${id}`);
    this.name = 'UserNotFoundError';
  }
}

export class GroupNotFoundError extends LuckPermsError {
  constructor(name: string) {
    super(`Group not found: ${name}`);
    this.name = 'GroupNotFoundError';
  }
}

export class TrackNotFoundError extends LuckPermsError {
  constructor(name: string) {
    super(`Track not found: ${name}`);
    this.name = 'TrackNotFoundError';
  }
}

export class CircularInheritanceError extends LuckPermsError {
  constructor(cycle: string[]) {
    super(`Circular inheritance detected: ${cycle.join(' -> ')}`);
    this.name = 'CircularInheritanceError';
  }
}

export class PromotionError extends LuckPermsError {
  constructor(userId: string, trackName: string, reason: string) {
    super(`Cannot promote user '${userId}' on track '${trackName}': ${reason}`);
    this.name = 'PromotionError';
  }
}

export class DemotionError extends LuckPermsError {
  constructor(userId: string, trackName: string, reason: string) {
    super(`Cannot demote user '${userId}' on track '${trackName}': ${reason}`);
    this.name = 'DemotionError';
  }
}
