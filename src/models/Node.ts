export type NodeType =
  | 'permission'
  | 'inheritance'
  | 'prefix'
  | 'suffix'
  | 'meta'
  | 'weight'
  | 'display_name';

export type Context = Record<string, string[]>;

export interface Node {
  key: string;
  type: NodeType;
  value: boolean;
  context: Context;
  expiry: number | null;
}
