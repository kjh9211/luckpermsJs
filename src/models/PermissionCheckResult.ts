import type { Node } from './Node.js';

export interface PermissionCheckResult {
  value: boolean;
  node: Node | null;
  trace: string[];
}
