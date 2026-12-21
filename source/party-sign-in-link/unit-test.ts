import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { readAccountParty } from "@sharadox/party-web-library/account-party-read";
import { createParty } from "@sharadox/party-web-library/party-create";
import { linkParty } from "@sharadox/party-web-library/party-link";
import { linkPartyOnSignIn } from "@sharadox/party-web-library/party-sign-in-link";
import { createTestPartyDatabase } from "@sharadox/party-web-library/test-party-database";
import type { TestPartyDatabase } from "@sharadox/party-web-library/test-party-database/type";

let memory: TestPartyDatabase;
beforeAll(async () => {
  memory = await createTestPartyDatabase();
});
afterAll(() => memory.close());

const emails = (...list: string[]) => vi.fn(async () => list);

test("links the one party without an Account that has a verified email, in any case", async () => {
  const partyId = await createParty(memory.database, { name: "Ana", kind: "person", emails: ["ana@example.com"] });
  const accountId = await memory.createAccount();
  const readVerifiedEmails = emails("other@example.com", " ANA@Example.com");
  expect(await linkPartyOnSignIn(memory.database, { accountId, readVerifiedEmails })).toEqual({
    outcome: "linked",
    partyId,
  });
  expect(readVerifiedEmails).toHaveBeenCalledWith(accountId);
  expect(await readAccountParty(memory.database, accountId)).toBe(partyId);
  // Already linked: the emails aren't even read.
  const again = emails();
  expect(await linkPartyOnSignIn(memory.database, { accountId, readVerifiedEmails: again })).toEqual({
    outcome: "already-linked",
    partyId,
  });
  expect(again).not.toHaveBeenCalled();
});

test("links nothing without a match, without verified emails, or to a party with another Account", async () => {
  const partyId = await createParty(memory.database, { name: "Rui", kind: "person", emails: ["rui@example.com"] });
  await linkParty(memory.database, { partyId, accountId: await memory.createAccount() });
  const accountId = await memory.createAccount();
  expect(await linkPartyOnSignIn(memory.database, { accountId, readVerifiedEmails: emails() })).toEqual({
    outcome: "none",
  });
  expect(
    await linkPartyOnSignIn(memory.database, { accountId, readVerifiedEmails: emails("nobody@example.com") }),
  ).toEqual({ outcome: "none" });
  expect(
    await linkPartyOnSignIn(memory.database, { accountId, readVerifiedEmails: emails("rui@example.com") }),
  ).toEqual({
    outcome: "none",
  });
});

test("links none when several parties match, and names them for staff", async () => {
  const first = await createParty(memory.database, { name: "Rita", kind: "person", emails: ["rita@example.com"] });
  const second = await createParty(memory.database, {
    name: "Loja da Rita",
    kind: "company",
    emails: ["loja@example.com", "rita@example.com"],
  });
  const accountId = await memory.createAccount();
  const link = await linkPartyOnSignIn(memory.database, { accountId, readVerifiedEmails: emails("rita@example.com") });
  expect(link).toEqual({ outcome: "ambiguous", partyIds: [first, second].sort() });
  expect(await readAccountParty(memory.database, accountId)).toBeNull();
});

test("changes nothing when the Account was linked meanwhile", async () => {
  const partyId = await createParty(memory.database, { name: "Eva", kind: "person", emails: ["eva@example.com"] });
  const other = await createParty(memory.database, { name: "Eva Lda", kind: "company" });
  const accountId = await memory.createAccount();
  const readVerifiedEmails = vi.fn(async () => {
    await linkParty(memory.database, { partyId: other, accountId });
    return ["eva@example.com"];
  });
  expect(await linkPartyOnSignIn(memory.database, { accountId, readVerifiedEmails })).toEqual({ outcome: "none" });
  expect(await readAccountParty(memory.database, accountId)).toBe(other);
  expect(partyId).toBeTruthy();
});
