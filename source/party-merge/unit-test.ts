import { sql } from "kysely";
import { afterAll, beforeAll, expect, test } from "vitest";
import { createParty } from "@sharadox/party-web-library/party-create";
import { linkParty } from "@sharadox/party-web-library/party-link";
import { mergeParties } from "@sharadox/party-web-library/party-merge";
import { readParty } from "@sharadox/party-web-library/party-read";
import { createTestPartyDatabase } from "@sharadox/party-web-library/test-party-database";
import type { TestPartyDatabase } from "@sharadox/party-web-library/test-party-database/type";

let memory: TestPartyDatabase;
beforeAll(async () => {
  memory = await createTestPartyDatabase();
  // Other libraries' tables: a job's client, and a payment customer once per party.
  await sql`create table job (id uuid primary key default uuidv7(), client_party_id uuid not null references party (id) on delete restrict);
    create table payment_customer (id uuid primary key default uuidv7(), party_id uuid not null unique references party (id))`.execute(
    memory.database,
  );
});
afterAll(() => memory.close());

const MISSING = "01900000-0000-7000-8000-000000000000";
const address = (line1: string, billing = false) => ({
  line1,
  postalCode: "8000-100",
  locality: "Faro",
  countryCode: "PT",
  billing,
});

test("merges a duplicate into the kept party, moving what it holds and what others keep about it", async () => {
  const company = await createParty(memory.database, { name: "Hotel", kind: "company" });
  const kept = await createParty(memory.database, {
    name: "Ana Silva",
    kind: "person",
    roles: ["client"],
    emails: ["ana@example.com"],
    telephones: ["+351912345678"],
    addresses: [address("Rua 1")],
  });
  const merged = await createParty(memory.database, {
    name: "Ana S.",
    kind: "person",
    roles: ["referrer"],
    taxNumber: { countryCode: "PT", value: "501964843" },
    emails: ["ana.silva@example.com", "ana@example.com"],
    telephones: ["+351912345678", "+351289000000"],
    addresses: [address("Rua 2", true)],
    language: "en",
  });
  await sql`insert into platform.party_contact_person (company_party_id, person_party_id) values (${company}, ${merged})`.execute(
    memory.database,
  );
  await memory.database.insertInto("party_note").values({ party_id: merged, text: "Called." }).execute();
  const account = await memory.createAccount();
  await linkParty(memory.database, { partyId: merged, accountId: account });
  await sql`insert into job (client_party_id) values (${merged})`.execute(memory.database);
  await mergeParties(memory.database, { partyId: kept, mergedPartyId: merged });
  expect(await readParty(memory.database, merged)).toBeNull();
  const party = await readParty(memory.database, kept);
  expect(party).toMatchObject({
    name: "Ana Silva",
    roles: ["client", "referrer"],
    taxNumber: { countryCode: "PT", value: "501964843" },
    emails: ["ana@example.com", "ana.silva@example.com"],
    telephones: ["+351912345678", "+351289000000"],
    language: "en",
    accountId: account,
  });
  expect(party!.addresses.map(({ line1, billing }) => [line1, billing])).toEqual([
    ["Rua 1", false],
    ["Rua 2", true],
  ]);
  expect(party!.notes.map(({ text }) => text)).toEqual(["Called."]);
  expect(party!.companies.map(({ id }) => id)).toEqual([company]);
  const { rows } = await sql<{ client_party_id: string }>`select client_party_id from job`.execute(memory.database);
  expect(rows).toEqual([{ client_party_id: kept }]);
});

test("keeps the kept party's own billing address, and moves a company's people", async () => {
  const person = await createParty(memory.database, { name: "Rui", kind: "person" });
  const kept = await createParty(memory.database, {
    name: "Loja",
    kind: "company",
    addresses: [address("Rua 3", true)],
    language: "pt",
    taxNumber: { countryCode: "ES", value: "B7654321" },
  });
  const merged = await createParty(memory.database, {
    name: "Loja Lda",
    kind: "company",
    addresses: [address("Rua 4", true)],
    contactPersonIds: [person],
    language: "en",
  });
  await mergeParties(memory.database, { partyId: kept, mergedPartyId: merged });
  const party = await readParty(memory.database, kept);
  expect(party!.addresses.map(({ line1, billing }) => [line1, billing])).toEqual([
    ["Rua 3", true],
    ["Rua 4", false],
  ]);
  expect(party!.contactPersons.map(({ id }) => id)).toEqual([person]);
  expect(party!.language).toBe("pt");
  expect(party!.taxNumber).toEqual({ countryCode: "ES", value: "B7654321" });
});

test("refuses parties that can't become one", async () => {
  const party = () => createParty(memory.database, { name: "Ana", kind: "person" });
  const first = await party();
  await expect(mergeParties(memory.database, { partyId: first, mergedPartyId: first })).rejects.toThrow("merge-same");
  await expect(mergeParties(memory.database, { partyId: first, mergedPartyId: MISSING })).rejects.toThrow(
    "party-missing",
  );
  // Each linked to an Account.
  const second = await party();
  await linkParty(memory.database, { partyId: first, accountId: await memory.createAccount() });
  await linkParty(memory.database, { partyId: second, accountId: await memory.createAccount() });
  await expect(mergeParties(memory.database, { partyId: first, mergedPartyId: second })).rejects.toThrow(
    "merge-conflict",
  );
  // Each with a tax number.
  const taxed = await createParty(memory.database, {
    name: "A",
    kind: "person",
    taxNumber: { countryCode: "PT", value: "100000010" },
  });
  const alsoTaxed = await createParty(memory.database, {
    name: "B",
    kind: "person",
    taxNumber: { countryCode: "ES", value: "X1" },
  });
  await expect(mergeParties(memory.database, { partyId: taxed, mergedPartyId: alsoTaxed })).rejects.toThrow(
    "merge-conflict",
  );
  // A company's people into a person, a person's companies into a company.
  const person = await party();
  const company = await createParty(memory.database, { name: "Loja", kind: "company", contactPersonIds: [person] });
  const otherCompany = await createParty(memory.database, { name: "Loja 2", kind: "company" });
  await expect(mergeParties(memory.database, { partyId: person, mergedPartyId: company })).rejects.toThrow(
    "merge-conflict",
  );
  await expect(mergeParties(memory.database, { partyId: otherCompany, mergedPartyId: person })).rejects.toThrow(
    "merge-conflict",
  );
  // Another table holding both once where it may hold one.
  const third = await party();
  const fourth = await party();
  await sql`insert into payment_customer (party_id) values (${third}), (${fourth})`.execute(memory.database);
  await expect(mergeParties(memory.database, { partyId: third, mergedPartyId: fourth })).rejects.toThrow(
    "merge-conflict",
  );
  await expect(mergeParties(memory.database, { partyId: "not an id", mergedPartyId: fourth })).rejects.toThrow(
    "invalid input syntax for type uuid",
  );
});
