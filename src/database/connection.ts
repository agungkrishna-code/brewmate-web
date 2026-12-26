/**
 * Opens the browser database and keeps it to one tab.
 *
 * The files can be open once, so the tab that uses them holds a Web Lock. A
 * second tab reports `busy`; when the user picks that tab, it asks the first one
 * to let go over a BroadcastChannel and waits for the lock.
 */

import type { BindParams, RunResult, SQLiteDatabase } from './client';
import { initializeDatabase } from './database';
import type { DatabaseCall, DatabaseReply, DatabaseRequest } from './protocol';

const LOCK_NAME = 'brewmate-database';
const RELEASE_MESSAGE = 'release';
const TAKEOVER_TIMEOUT_MS = 6000;
const OPEN_RETRIES = 10;
const RETRY_DELAY_MS = 300;

export type ConnectionProblem = 'busy' | 'released' | 'unsupported' | 'failed';

export type ConnectionState =
  | { status: 'opening' }
  | { status: 'ready'; db: SQLiteDatabase }
  | { status: ConnectionProblem; message?: string };

class WorkerDatabase implements SQLiteDatabase {
  private readonly worker = new Worker(new URL('./worker.ts', import.meta.url), {
    type: 'module',
    name: 'brewmate-database',
  });
  private readonly waiting = new Map<
    number,
    { resolve: (value: unknown) => void; reject: (error: Error) => void }
  >();
  private nextId = 0;
  private lastTransaction: Promise<unknown> = Promise.resolve();

  constructor() {
    this.worker.onmessage = ({ data }: MessageEvent<DatabaseReply>) => {
      const call = this.waiting.get(data.id);
      this.waiting.delete(data.id);
      if (data.error != null) call?.reject(new Error(data.error));
      else call?.resolve(data.result);
    };
    this.worker.onerror = (event) => {
      this.rejectAll(event.message || 'The database worker stopped.');
    };
  }

  call<T>(request: DatabaseRequest): Promise<T> {
    this.nextId += 1;
    const id = this.nextId;
    return new Promise<T>((resolve, reject) => {
      this.waiting.set(id, { resolve: resolve as (value: unknown) => void, reject });
      this.worker.postMessage({ id, request } satisfies DatabaseCall);
    });
  }

  execAsync(sql: string): Promise<void> {
    return this.call({ type: 'exec', sql });
  }

  runAsync(sql: string, ...params: BindParams): Promise<RunResult> {
    return this.call({ type: 'run', sql, params: flatten(params) });
  }

  getAllAsync<T>(sql: string, ...params: BindParams): Promise<T[]> {
    return this.call({ type: 'all', sql, params: flatten(params) });
  }

  getFirstAsync<T>(sql: string, ...params: BindParams): Promise<T | null> {
    return this.call({ type: 'first', sql, params: flatten(params) });
  }

  withTransactionAsync(task: () => Promise<void>): Promise<void> {
    const run = async () => {
      await this.execAsync('BEGIN');
      try {
        await task();
        await this.execAsync('COMMIT');
      } catch (error) {
        await this.execAsync('ROLLBACK').catch(() => undefined);
        throw error;
      }
    };
    const result = this.lastTransaction.then(run);
    this.lastTransaction = result.catch(() => undefined);
    return result;
  }

  async close(): Promise<void> {
    await this.call({ type: 'close' }).catch(() => undefined);
    this.worker.terminate();
    this.rejectAll('The database is open in another tab.');
  }

  private rejectAll(message: string): void {
    for (const call of this.waiting.values()) call.reject(new Error(message));
    this.waiting.clear();
  }
}

function flatten(params: BindParams): (string | number | null)[] {
  return params.flat().map((value) => value ?? null);
}

function isSupported(): boolean {
  return (
    typeof Worker !== 'undefined' &&
    typeof navigator.locks?.request === 'function' &&
    typeof navigator.storage?.getDirectory === 'function'
  );
}

let state: ConnectionState = { status: 'opening' };
let started = false;
const listeners = new Set<() => void>();
const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(LOCK_NAME);

function setState(next: ConnectionState): void {
  state = next;
  for (const listener of listeners) listener();
}

async function openWithRetry(db: WorkerDatabase): Promise<void> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await db.call({ type: 'open' });
      return;
    } catch (error) {
      if (attempt >= OPEN_RETRIES) throw error;
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
}

/** Uses the database for as long as this tab keeps the lock. */
async function hold(): Promise<void> {
  const db = new WorkerDatabase();
  try {
    await openWithRetry(db);
    await initializeDatabase(db);
  } catch (caught) {
    await db.close();
    setState({ status: 'failed', message: caught instanceof Error ? caught.message : undefined });
    return;
  }

  // Asks the browser not to clear the data when the disk runs low.
  navigator.storage.persist?.().catch(() => undefined);
  setState({ status: 'ready', db });

  await new Promise<void>((resolve) => {
    const onMessage = (event: MessageEvent) => {
      if (event.data !== RELEASE_MESSAGE) return;
      channel?.removeEventListener('message', onMessage);
      resolve();
    };
    channel?.addEventListener('message', onMessage);
  });
  setState({ status: 'released' });
  await db.close();
}

function connect(takeOver: boolean): void {
  if (!isSupported()) {
    setState({ status: 'unsupported' });
    return;
  }
  setState({ status: 'opening' });
  if (takeOver) channel?.postMessage(RELEASE_MESSAGE);

  const options: LockOptions = takeOver
    ? { signal: AbortSignal.timeout(TAKEOVER_TIMEOUT_MS) }
    : { ifAvailable: true };
  navigator.locks
    .request(LOCK_NAME, options, async (lock) => {
      if (lock) await hold();
      else setState({ status: 'busy' });
    })
    .catch(() => setState({ status: 'busy' }));
}

/** Opens the database once per page load. */
export function openConnection(): void {
  if (started) return;
  started = true;
  connect(false);
}

/** Moves the database from another tab to this one, or tries again after a failure. */
export function takeOverDatabase(): void {
  connect(true);
}

export const connectionStore = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot: (): ConnectionState => state,
};
