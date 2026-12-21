import type { Kysely } from "kysely";

/**
 * Runs `work` in a transaction: the one `database` already is, or a new one (Postgres transactions don't nest), so a
 * function is all or nothing on its own and still joins a caller's transaction.
 *
 * @example
 * await inTransaction(database, async (transaction) => {
 *   await createParty(transaction, { name: "Ana Silva", kind: "person" });
 * });
 */
export function inTransaction<Schema, Result>(
  database: Kysely<Schema>,
  work: (transaction: Kysely<Schema>) => Promise<Result>,
): Promise<Result> {
  if (database.isTransaction) return work(database);
  return database.transaction().execute(work);
}
