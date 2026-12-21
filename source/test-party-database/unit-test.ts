import { sql } from "kysely";
import { afterAll, beforeAll, expect, test } from "vitest";
import { createTestPartyDatabase } from "@sharadox/party-web-library/test-party-database";
import type { TestPartyDatabase } from "@sharadox/party-web-library/test-party-database/type";

let memory: TestPartyDatabase;
beforeAll(async () => {
  memory = await createTestPartyDatabase();
});
afterAll(() => memory.close());

test("gives a migrated platform schema, first in the search path, with stand-in accounts and actors", async () => {
  const { rows } = await sql<{ schema: string }>`select current_schema() as schema`.execute(memory.database);
  expect(rows[0]!.schema).toBe("platform");
  const account = await memory.createAccount();
  const actor = await memory.createActor();
  expect(account).toMatch(/^[0-9a-f-]{36}$/);
  expect(actor).not.toBe(account);
  await memory.deleteAccount(account);
  const left = await sql`select 1 from account.account where id = ${account}`.execute(memory.database);
  expect(left.rows).toEqual([]);
});
