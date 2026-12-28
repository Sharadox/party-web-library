import { afterAll, beforeAll, expect, test } from "vitest";
import { readAccountParty } from "@sharadox/party-web-library/account-party-read";
import { createParty } from "@sharadox/party-web-library/party-create";
import { linkParty } from "@sharadox/party-web-library/party-link";
import { unlinkParty } from "@sharadox/party-web-library/party-unlink";
import { createTestPartyDatabase } from "@sharadox/party-web-library/test-party-database";
import type { TestPartyDatabase } from "@sharadox/party-web-library/test-party-database/type";

let memory: TestPartyDatabase;
beforeAll(async () => {
  memory = await createTestPartyDatabase();
});
afterAll(() => memory.close());

const MISSING = "01900000-0000-7000-8000-000000000000";

test("links a party to an Account once each way, and unlinks it", async () => {
  const partyId = await createParty(memory.database, { name: "Ana", kind: "person" });
  const other = await createParty(memory.database, { name: "Rui", kind: "person" });
  const accountId = await memory.createAccount();
  const otherAccount = await memory.createAccount();
  expect(await readAccountParty(memory.database, accountId)).toBeNull();
  await linkParty(memory.database, { partyId, accountId });
  await linkParty(memory.database, { partyId, accountId });
  expect(await readAccountParty(memory.database, accountId)).toBe(partyId);
  await expect(linkParty(memory.database, { partyId, accountId: otherAccount })).rejects.toThrow("party-linked");
  await expect(linkParty(memory.database, { partyId: other, accountId })).rejects.toThrow("account-taken");
  await expect(linkParty(memory.database, { partyId: MISSING, accountId })).rejects.toThrow("party-missing");
  await unlinkParty(memory.database, partyId);
  await unlinkParty(memory.database, partyId);
  expect(await readAccountParty(memory.database, accountId)).toBeNull();
  await expect(unlinkParty(memory.database, MISSING)).rejects.toThrow("party-missing");
});
