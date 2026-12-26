/** Database access for pages. */

import { useCallback, useEffect, useRef, useState } from 'react';

import { useDatabase } from '@/contexts/database-context';
import type { SQLiteDatabase } from '@/database/client';

export { useDatabase };

interface QueryResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

/**
 * The last result of each list, shown while the fresh one loads. Without it a list
 * is empty for a moment on "back", and the browser cannot restore its scroll position.
 */
const lastResults = new Map<string, unknown>();

interface QueryOptions {
  /** Re-runs the query when a page-level parameter changes. */
  key?: string;
  /** Names the result, to show it again the next time the page opens. */
  remember?: string;
}

/**
 * Runs an async query when the page opens and exposes a `reload` function. The
 * loader is held in a ref, so put whatever it depends on in `key`.
 */
export function useQuery<T>(
  loader: (db: SQLiteDatabase) => Promise<T>,
  { key = '', remember }: QueryOptions = {}
): QueryResult<T> {
  const db = useDatabase();
  const loaderRef = useRef(loader);

  const [data, setData] = useState<T | null>(() =>
    remember ? ((lastResults.get(remember) as T | undefined) ?? null) : null
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);

  // Declared before the query effect so the ref is current when the query runs.
  useEffect(() => {
    loaderRef.current = loader;
  }, [loader]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await loaderRef.current(db);
        if (cancelled) return;
        if (remember) lastResults.set(remember, result);
        setData(result);
        setError(null);
      } catch (caught) {
        if (cancelled) return;
        setError(caught instanceof Error ? caught.message : 'Could not read the database.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [db, key, remember, version]);

  return { data, loading, error, reload };
}
