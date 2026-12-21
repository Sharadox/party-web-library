import { afterAll, beforeAll, expect, test } from "vitest";
import { createParty } from "@sharadox/party-web-library/party-create";
import { readParty } from "@sharadox/party-web-library/party-read";
import { updateParty } from "@sharadox/party-web-library/party-update";
import { createTestPartyDatabase } from "@sharadox/party-web-library/test-party-database";
import type { TestPartyDatabase } from "@sharadox/party-web-library/test-party-database/type";

let memory: TestPartyDatabase;
beforeAll(async () => {
  memory = await createTestPartyDatabase();
});
afterAll(() => memory.close());

const RUA = { line1: "Rua 1", postalCode: "8000-100", locality: "Faro", countryCode: "PT" };
const AVENIDA = { line1: "Avenida 2", postalCode: "8000-200", locality: "Faro", countryCode: "PT" };

test("refuses a party that isn't there", async () => {
  await expect(
    updateParty(memory.database, { partyId: "01900000-0000-7000-8000-000000000000", name: "Ana" }),
  ).rejects.toThrow("party-missing");
});

test("replaces what is given and keeps what isn't", async () => {
  const partyId = await createParty(memory.database, {
    name: "Ana",
    kind: "person",
    roles: ["client"],
    taxNumber: { countryCode: "PT", value: "501964843" },
    emails: ["ana@example.com", "ana.silva@example.com"],
    telephones: ["+351912345678"],
    language: "pt",
  });
  await updateParty(memory.database, {
    partyId,
    name: "Ana Silva",
    roles: ["supplier", "referrer"],
    emails: ["ana.silva@example.com", "new@example.com"],
    telephones: ["+351 912 345 678", "+351 289 000 000"],
  });
  expect(await readParty(memory.database, partyId)).toMatchObject({
    name: "Ana Silva",
    kind: "person",
    roles: ["supplier", "referrer"],
    taxNumber: { countryCode: "PT", value: "501964843" },
    emails: ["ana.silva@example.com", "new@example.com"],
    telephones: ["+351912345678", "+351289000000"],
    language: "pt",
  });
  // The same tax number again is no conflict; null and empty lists remove.
  await updateParty(memory.database, { partyId, taxNumber: { countryCode: "PT", value: "501964843" } });
  await updateParty(memory.database, {
    partyId,
    taxNumber: null,
    emails: [],
    telephones: [],
    language: null,
    roles: [],
  });
  expect(await readParty(memory.database, partyId)).toMatchObject({
    roles: [],
    taxNumber: null,
    emails: [],
    telephones: [],
    language: null,
  });
  await updateParty(memory.database, { partyId, taxNumber: { countryCode: "ES", value: "B12345678" }, language: "en" });
  expect(await readParty(memory.database, partyId)).toMatchObject({
    taxNumber: { countryCode: "ES", value: "B12345678" },
    language: "en",
  });
});

test("keeps the row of an address that reads the same, gives a changed one a new row, and moves the billing mark", async () => {
  const partyId = await createParty(memory.database, {
    name: "Rui",
    kind: "person",
    addresses: [RUA, { ...AVENIDA, billing: true }],
  });
  const before = (await readParty(memory.database, partyId))!.addresses;
  await updateParty(memory.database, {
    partyId,
    addresses: [
      { ...RUA, billing: true },
      { ...AVENIDA, line2: "Loja B" },
    ],
  });
  const after = (await readParty(memory.database, partyId))!.addresses;
  expect(after[0]).toEqual({ ...RUA, id: before[0]!.id, billing: true });
  expect(after[1]).toMatchObject({ ...AVENIDA, line2: "Loja B", billing: false });
  expect(after[1]!.id).not.toBe(before[1]!.id);
  // The old row stays for whatever else points at it, until swept.
  expect(
    await memory.database.selectFrom("address").select("id").where("id", "=", before[1]!.id).execute(),
  ).toHaveLength(1);
  await updateParty(memory.database, { partyId, addresses: [] });
  expect((await readParty(memory.database, partyId))!.addresses).toEqual([]);
});

test("switches a kind, unless contact persons would be left wrong", async () => {
  const person = await createParty(memory.database, { name: "Rui", kind: "person" });
  const company = await createParty(memory.database, { name: "Loja", kind: "company", contactPersonIds: [person] });
  await expect(updateParty(memory.database, { partyId: company, kind: "person" })).rejects.toThrow(
    "contact-person-invalid",
  );
  await expect(updateParty(memory.database, { partyId: person, kind: "company" })).rejects.toThrow(
    "contact-person-invalid",
  );
  await updateParty(memory.database, { partyId: company, kind: "company" });
  await updateParty(memory.database, { partyId: company, kind: "person", contactPersonIds: [] });
  expect((await readParty(memory.database, company))!.kind).toBe("person");
  await updateParty(memory.database, { partyId: company, kind: "company" });
  const other = await createParty(memory.database, { name: "Rita", kind: "person" });
  await updateParty(memory.database, { partyId: company, contactPersonIds: [other, person] });
  await updateParty(memory.database, { partyId: company, contactPersonIds: [other] });
  expect((await readParty(memory.database, company))!.contactPersons.map(({ id }) => id)).toEqual([other]);
});
