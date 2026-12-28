import { sql } from "kysely";
import { createMemoryDatabase } from "@sharadox/database-web-library/memory-database";
import { migrateParty } from "@sharadox/party-web-library/party-migrate";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";
import type { TestPartyDatabase } from "@sharadox/party-web-library/test-party-database/type";

/** Makes a row in one of the stand-in tables and returns its id. */
async function insertId(database: TestPartyDatabase["database"], table: "account" | "application_account") {
  const { rows } = await sql<{
    id: string;
  }>`insert into ${sql.table(`account.${table}`)} default values returning id`.execute(database);
  return rows[0]!.id;
}

/**
 * A Postgres in memory (PGlite) with the parties' tables migrated into `platform`, the connection looking there
 * first, and stand-ins for the account system's `account.account` and `account.application_account` (an id each):
 * for this library's tests, and for any application's tests of parties without the account system.
 *
 * @example
 * const memory = await createTestPartyDatabase();
 * const partyId = await createParty(memory.database, { name: "Ana Silva", kind: "person" });
 * await memory.close();
 */
export async function createTestPartyDatabase(): Promise<TestPartyDatabase> {
  const memory = await createMemoryDatabase<PartyDatabase>();
  const { database } = memory;
  await sql`create schema account;
    create table account.account (id uuid primary key default uuidv7());
    create table account.application_account (id uuid primary key default uuidv7())`.execute(database);
  await migrateParty(database);
  await sql`select set_config('search_path', 'platform, public', false)`.execute(database);
  return {
    ...memory,
    createAccount: () => insertId(database, "account"),
    createActor: () => insertId(database, "application_account"),
    deleteAccount: async (accountId) => {
      await sql`delete from account.account where id = ${accountId}`.execute(database);
    },
  };
}
