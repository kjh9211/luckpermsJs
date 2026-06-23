import type { Node } from './Node.js';

export interface Group {
  name: string;
  displayName: string | null;
  weight: number;
  nodes: Node[];
}
