import { sql } from "kysely";
import { afterAll, beforeAll, expect, test } from "vitest";
import { listReferences } from "@sharadox/party-web-library/reference-list";
import { createTestPartyDatabase } from "@sharadox/party-web-library/test-party-database";
import type { TestPartyDatabase } from "@sharadox/party-web-library/test-party-database/type";

let memory: TestPartyDatabase;
beforeAll(async () => {
  memory = await createTestPartyDatabase();
  await sql`create table job (id uuid primary key, client_party_id uuid references party (id), address_id uuid references address (id));
    create schema shop; create table shop.order (id uuid primary key, buyer_id uuid references platform.party (id))`.execute(
    memory.database,
  );
});
afterAll(() => memory.close());

test("finds other tables' keys to a party or an address, in any schema, leaving out the excluded ones", async () => {
  expect(await listReferences(memory.database, "party", ["party_email", "party_person"])).toContainEqual({
    schema: "platform",
    table: "job",
    column: "client_party_id",
  });
  const parties = await listReferences(memory.database, "party", ["party_email", "party_person"]);
  expect(parties).toContainEqual({ schema: "shop", table: "order", column: "buyer_id" });
  expect(parties.map(({ table }) => table)).not.toContain("party_email");
  expect(parties.map(({ table }) => table)).toContain("party_note");
  expect(await listReferences(memory.database, "address", ["address_line_2", "party_address"])).toEqual([
    { schema: "platform", table: "job", column: "address_id" },
  ]);
});
