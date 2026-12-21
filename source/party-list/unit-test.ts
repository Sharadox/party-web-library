import { afterAll, beforeAll, expect, test } from "vitest";
import { createParty } from "@sharadox/party-web-library/party-create";
import { linkParty } from "@sharadox/party-web-library/party-link";
import { listParties } from "@sharadox/party-web-library/party-list";
import { createTestPartyDatabase } from "@sharadox/party-web-library/test-party-database";
import type { TestPartyDatabase } from "@sharadox/party-web-library/test-party-database/type";

let memory: TestPartyDatabase;
let ana: string;
beforeAll(async () => {
  memory = await createTestPartyDatabase();
  ana = await createParty(memory.database, {
    name: "ana Silva",
    kind: "person",
    roles: ["client", "referrer"],
    emails: ["ana@example.com"],
  });
  await createParty(memory.database, {
    name: "Tecidos 100%",
    kind: "company",
    roles: ["supplier"],
    taxNumber: { countryCode: "PT", value: "501964843" },
  });
  await createParty(memory.database, { name: "Bruno", kind: "person", roles: ["client"], emails: ["b_r@example.com"] });
  await linkParty(memory.database, { partyId: ana, accountId: await memory.createAccount() });
});
afterAll(() => memory.close());

const names = async (input: Parameters<typeof listParties>[1]) =>
  (await listParties(memory.database, input)).items.map(({ name }) => name);

test("lists parties as summaries, in alphabetical order of their Names, case aside", async () => {
  const page = await listParties(memory.database);
  expect(page.items.map(({ name }) => name)).toEqual(["ana Silva", "Bruno", "Tecidos 100%"]);
  expect(page.items[0]).toEqual({
    id: ana,
    name: "ana Silva",
    kind: "person",
    roles: ["client", "referrer"],
    email: "ana@example.com",
    linked: true,
  });
  expect(page.items[2]).toMatchObject({ kind: "company", roles: ["supplier"], email: null, linked: false });
  expect(page.nextCursor).toBeNull();
});

test("lists a role's parties", async () => {
  expect(await names({ role: "client" })).toEqual(["ana Silva", "Bruno"]);
  expect(await names({ role: "supplier" })).toEqual(["Tecidos 100%"]);
  expect(await names({ role: "referrer" })).toEqual(["ana Silva"]);
});

test("searches the Name, the emails and the tax number, every word, matching % and _ as themselves", async () => {
  expect(await names({ search: "SILVA" })).toEqual(["ana Silva"]);
  expect(await names({ search: "ana silva" })).toEqual(["ana Silva"]);
  expect(await names({ search: "ana tecidos" })).toEqual([]);
  expect(await names({ search: "example" })).toEqual(["ana Silva", "Bruno"]);
  expect(await names({ search: "5019" })).toEqual(["Tecidos 100%"]);
  expect(await names({ search: "100%" })).toEqual(["Tecidos 100%"]);
  expect(await names({ search: "b_r" })).toEqual(["Bruno"]);
  expect(await names({ search: "a_a" })).toEqual([]);
  expect(await names({ search: "  " })).toEqual(["ana Silva", "Bruno", "Tecidos 100%"]);
});

test("reads a page at a time", async () => {
  const first = await listParties(memory.database, { limit: 2 });
  expect(first.items.map(({ name }) => name)).toEqual(["ana Silva", "Bruno"]);
  const second = await listParties(memory.database, { limit: 2, cursor: first.nextCursor });
  expect(second.items.map(({ name }) => name)).toEqual(["Tecidos 100%"]);
  await expect(listParties(memory.database, { limit: 101 })).rejects.toThrow("limit");
});
