/** Gives the app its database once this tab has it open. */

import type { SQLiteDatabase } from '@/database/client';
import { createContext, useContext } from 'react';

const DatabaseContext = createContext<SQLiteDatabase | null>(null);

export const DatabaseProvider = DatabaseContext.Provider;

export function useDatabase(): SQLiteDatabase {
  const db = useContext(DatabaseContext);
  if (!db) throw new Error('useDatabase must be used inside DatabaseProvider');
  return db;
}
