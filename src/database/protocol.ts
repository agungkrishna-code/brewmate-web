/** Messages between the page and the database worker. */

export type DatabaseRequest =
  | { type: 'open' }
  | { type: 'exec'; sql: string }
  | { type: 'run' | 'all' | 'first'; sql: string; params: (string | number | null)[] }
  | { type: 'close' };

export interface DatabaseCall {
  id: number;
  request: DatabaseRequest;
}

export interface DatabaseReply {
  id: number;
  result?: unknown;
  error?: string;
}
