/** Database entry point shared by the whole app. */

import type { SQLiteDatabase } from './client';

import { migrate } from './migrations';

/**
 * Runs whenever a tab opens the database. Foreign keys must be enabled per
 * connection. WAL is left out: the browser's file system layer does not support it.
 */
export async function initializeDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await migrate(db);
}

export type { SQLiteDatabase };
