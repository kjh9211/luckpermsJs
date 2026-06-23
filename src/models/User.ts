import type { Node } from './Node.js';

export interface User {
  id: string;
  username: string | null;
  nodes: Node[];
}
