import { sql } from "kysely";
import { afterAll, beforeAll, expect, test } from "vitest";
import { deleteUnusedAddresses } from "@sharadox/party-web-library/address-unused-delete";
import { createParty } from "@sharadox/party-web-library/party-create";
import { readParty } from "@sharadox/party-web-library/party-read";
import { updateParty } from "@sharadox/party-web-library/party-update";
import { createTestPartyDatabase } from "@sharadox/party-web-library/test-party-database";
import type { TestPartyDatabase } from "@sharadox/party-web-library/test-party-database/type";

let memory: TestPartyDatabase;
beforeAll(async () => {
  memory = await createTestPartyDatabase();
  await sql`create table job_address (id uuid primary key default uuidv7(), address_id uuid not null references address (id) on delete restrict)`.execute(
    memory.database,
  );
});
afterAll(() => memory.close());

const address = (line1: string, line2?: string) => ({
  line1,
  ...(line2 ? { line2 } : {}),
  postalCode: "8000-100",
  locality: "Faro",
  countryCode: "PT",
});

test("deletes only the addresses nothing points at", async () => {
  const partyId = await createParty(memory.database, {
    name: "Ana",
    kind: "person",
    addresses: [address("Rua 1", "Andar 2"), address("Rua 2"), address("Rua 3")],
  });
  const [first, second] = (await readParty(memory.database, partyId))!.addresses;
  // A job still points at the second; the first is changed away; the third stays the party's.
  await sql`insert into job_address (address_id) values (${second!.id})`.execute(memory.database);
  await updateParty(memory.database, { partyId, addresses: [address("Rua 1", "Andar 3"), address("Rua 3")] });
  expect(await deleteUnusedAddresses(memory.database)).toBe(1);
  const left = await memory.database.selectFrom("address").select("id").execute();
  expect(left.map(({ id }) => id)).toContain(second!.id);
  expect(left.map(({ id }) => id)).not.toContain(first!.id);
  expect(left).toHaveLength(3);
  expect(await deleteUnusedAddresses(memory.database)).toBe(0);
});
