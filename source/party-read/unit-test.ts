import { afterAll, beforeAll, expect, test } from "vitest";
import { createParty } from "@sharadox/party-web-library/party-create";
import { readParty } from "@sharadox/party-web-library/party-read";
import { createTestPartyDatabase } from "@sharadox/party-web-library/test-party-database";
import type { TestPartyDatabase } from "@sharadox/party-web-library/test-party-database/type";

let memory: TestPartyDatabase;
beforeAll(async () => {
  memory = await createTestPartyDatabase();
});
afterAll(() => memory.close());

test("reads nothing for a party that isn't there", async () => {
  expect(await readParty(memory.database, "01900000-0000-7000-8000-000000000000")).toBeNull();
});

test("reads a bare party, its linked Account and its notes, newest first, with who wrote them", async () => {
  const id = await createParty(memory.database, { name: "Ana", kind: "person", roles: ["supplier"] });
  const account = await memory.createAccount();
  const actor = await memory.createActor();
  await memory.database.insertInto("party_account").values({ party_id: id, account_id: account }).execute();
  await memory.database.insertInto("party_note").values({ party_id: id, text: "First." }).execute();
  await memory.database.insertInto("party_note").values({ party_id: id, text: "Second.", created_by: actor }).execute();
  const party = await readParty(memory.database, id);
  expect(party).toMatchObject({
    name: "Ana",
    kind: "person",
    roles: ["supplier"],
    taxNumber: null,
    emails: [],
    telephones: [],
    addresses: [],
    language: null,
    accountId: account,
    contactPersons: [],
  });
  expect(party!.notes.map(({ text, createdBy }) => [text, createdBy])).toEqual([
    ["Second.", actor],
    ["First.", null],
  ]);
});
