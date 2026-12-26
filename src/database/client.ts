/**
 * The database interface every service is written against.
 *
 * It has the few methods the services call, with the names the Android app uses,
 * so SQL and migrations stay the same in both projects. `connection.ts`
 * implements it in the browser; the tests implement it on `node:sqlite`.
 */

export type BindValue = string | number | null | undefined;
export type BindParams = BindValue[] | [BindValue[]];

export interface RunResult {
  changes: number;
  lastInsertRowId: number;
}

export interface SQLiteDatabase {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, ...params: BindParams): Promise<RunResult>;
  getAllAsync<T>(sql: string, ...params: BindParams): Promise<T[]>;
  getFirstAsync<T>(sql: string, ...params: BindParams): Promise<T | null>;
  /**
   * Runs `task` between BEGIN and COMMIT. Transactions wait for each other, so
   * never open one inside another.
   */
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}
