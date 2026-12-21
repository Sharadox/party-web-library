import { sql } from "kysely";
import { afterAll, beforeAll, expect, test } from "vitest";
import { createMemoryDatabase } from "@sharadox/database-web-library/memory-database";
import { migrateParty } from "@sharadox/party-web-library/party-migrate";
import { PARTY_MIGRATION_TABLE } from "@sharadox/party-web-library/party-migration";
import type { MemoryDatabase } from "@sharadox/database-web-library/memory-database/type";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";

let memory: MemoryDatabase<PartyDatabase>;
let before: string;

const searchPath = async () =>
  (await sql<{ path: string }>`select current_setting('search_path') as path`.execute(memory.database)).rows[0]!.path;

beforeAll(async () => {
  memory = await createMemoryDatabase<PartyDatabase>();
  await sql`create schema people; create table people.person (id uuid primary key); create table people.actor (id uuid primary key)`.execute(
    memory.database,
  );
  before = await searchPath();
});
afterAll(() => memory.close());

test("creates the schema, applies every migration once, and leaves the connection's search path as it was", async () => {
  const options = { schema: "shop", accountTable: "people.person", actorTable: "people.actor" };
  const applied = await migrateParty(memory.database, options);
  expect(applied[0]).toBe("0001-party");
  expect(await migrateParty(memory.database, options)).toEqual([]);
  expect(await searchPath()).toBe(before);
  const tables = await sql<{ table_name: string }>`select table_name from information_schema.tables
    where table_schema = 'shop' order by table_name`.execute(memory.database);
  expect(tables.rows.map(({ table_name }) => table_name)).toContain("party");
  expect(tables.rows.map(({ table_name }) => table_name)).toContain(PARTY_MIGRATION_TABLE);
});

test("puts the search path back when a migration fails", async () => {
  await expect(migrateParty(memory.database, { schema: "broken", accountTable: "people.nothing" })).rejects.toThrow();
  expect(await searchPath()).toBe(before);
});

test("refuses a schema that isn't a plain name", async () => {
  await expect(migrateParty(memory.database, { schema: "Shop; drop" })).rejects.toThrow("is not a plain schema name");
});
