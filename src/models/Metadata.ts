export interface Metadata {
  prefix: string | null;
  suffix: string | null;
  weight: number | null;
  meta: Record<string, string>;
}
