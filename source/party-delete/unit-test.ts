import { sql } from "kysely";
import { afterAll, beforeAll, expect, test } from "vitest";
import { createParty } from "@sharadox/party-web-library/party-create";
import { deleteParty } from "@sharadox/party-web-library/party-delete";
import { createTestPartyDatabase } from "@sharadox/party-web-library/test-party-database";
import type { TestPartyDatabase } from "@sharadox/party-web-library/test-party-database/type";

let memory: TestPartyDatabase;
beforeAll(async () => {
  memory = await createTestPartyDatabase();
  // Another library's table that needs its party (a job's client).
  await sql`create table job (id uuid primary key default uuidv7(), client_party_id uuid not null references party (id) on delete restrict);
    create table quotation (id uuid primary key default uuidv7(), party_id uuid not null references party (id))`.execute(
    memory.database,
  );
});
afterAll(() => memory.close());

test("deletes a party with everything it holds", async () => {
  const partyId = await createParty(memory.database, { name: "Ana", kind: "person", emails: ["ana@example.com"] });
  await deleteParty(memory.database, partyId);
  expect(await memory.database.selectFrom("party_email").selectAll().execute()).toEqual([]);
  await expect(deleteParty(memory.database, partyId)).rejects.toThrow("party-missing");
});

test("refuses while something else still needs the party", async () => {
  const partyId = await createParty(memory.database, { name: "Rui", kind: "person" });
  await sql`insert into job (client_party_id) values (${partyId})`.execute(memory.database);
  await expect(deleteParty(memory.database, partyId)).rejects.toThrow("party-in-use");
  const other = await createParty(memory.database, { name: "Rita", kind: "person" });
  await sql`insert into quotation (party_id) values (${other})`.execute(memory.database);
  await expect(deleteParty(memory.database, other)).rejects.toThrow("party-in-use");
});

test("lets other errors through", async () => {
  await expect(deleteParty(memory.database, "not an id")).rejects.toThrow("invalid input syntax for type uuid");
});
