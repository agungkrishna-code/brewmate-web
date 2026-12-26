/**
 * Runs SQLite in a worker, on files in the browser's private file system (OPFS).
 *
 * The `opfs-sahpool` VFS needs no cross-origin isolation headers, so the site
 * works on any static host. Its files can be open in one tab only;
 * `connection.ts` makes sure of that.
 */

import sqlite3InitModule, { type Database } from '@sqlite.org/sqlite-wasm';

import type { DatabaseCall, DatabaseReply, DatabaseRequest } from './protocol';

type Sqlite3 = Awaited<ReturnType<typeof sqlite3InitModule>>;

let sqlite3: Sqlite3 | null = null;
let db: Database | null = null;

const POOL_OPTIONS = {
  name: 'brewmate',
  directory: '/brewmate',
  // A tab that has just let go can hold its files a moment longer. The option
  // exists, but the package's types leave it out.
  forceReinitIfPreviouslyFailed: true,
};

async function open(): Promise<void> {
  if (db) return;
  sqlite3 ??= await sqlite3InitModule();
  const pool = await sqlite3.installOpfsSAHPoolVfs(POOL_OPTIONS);
  db = new pool.OpfsSAHPoolDb('/brewmate.db');
}

function handle(request: Exclude<DatabaseRequest, { type: 'open' }>): unknown {
  if (request.type === 'close') {
    db?.close();
    db = null;
    return undefined;
  }
  if (!db || !sqlite3) throw new Error('The database is closed.');

  if (request.type === 'exec') {
    db.exec(request.sql);
    return undefined;
  }

  const bind = request.params.length > 0 ? request.params : undefined;
  if (request.type === 'run') {
    db.exec({ sql: request.sql, bind });
    return {
      changes: Number(db.changes()),
      lastInsertRowId: Number(sqlite3.capi.sqlite3_last_insert_rowid(db)),
    };
  }

  const rows = db.selectObjects(request.sql, bind);
  return request.type === 'all' ? rows : (rows[0] ?? null);
}

self.onmessage = async ({ data }: MessageEvent<DatabaseCall>) => {
  const reply: DatabaseReply = { id: data.id };
  try {
    if (data.request.type === 'open') await open();
    else reply.result = handle(data.request);
  } catch (caught) {
    reply.error = caught instanceof Error ? caught.message : String(caught);
  }
  self.postMessage(reply);
};
