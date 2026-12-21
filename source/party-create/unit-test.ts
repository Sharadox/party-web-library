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

test("creates a client before it has any Account, with every detail kept normalized", async () => {
  const person = await createParty(memory.database, { name: "Rui Costa", kind: "person" });
  const id = await createParty(
    memory.database,
    {
      name: "  Hotel   Sol ",
      kind: "company",
      roles: ["client", "referrer"],
      taxNumber: { countryCode: "pt", value: "PT 501 964 843" },
      emails: ["Reservas@HotelSol.pt", "geral@hotelsol.pt", "reservas@hotelsol.pt"],
      telephones: ["289 000 000", "+351 289 000 000", "+44 20 7946 0958"],
      addresses: [
        { line1: "Rua do Sol 1", postalCode: "8135-000", locality: "Almancil", countryCode: "PT" },
        {
          line1: "Avenida 5",
          line2: "Loja B",
          postalCode: "8000-100",
          locality: "Faro",
          countryCode: "pt",
          billing: true,
        },
      ],
      language: "PT",
      contactPersonIds: [person, person],
    },
    { callingCode: "351" },
  );
  const party = await readParty(memory.database, id);
  expect(party).toMatchObject({
    id,
    name: "Hotel Sol",
    kind: "company",
    roles: ["client", "referrer"],
    taxNumber: { countryCode: "PT", value: "501964843" },
    emails: ["reservas@hotelsol.pt", "geral@hotelsol.pt"],
    telephones: ["+351289000000", "+442079460958"],
    addresses: [
      { line1: "Rua do Sol 1", postalCode: "8135-000", locality: "Almancil", countryCode: "PT", billing: false },
      {
        line1: "Avenida 5",
        line2: "Loja B",
        postalCode: "8000-100",
        locality: "Faro",
        countryCode: "PT",
        billing: true,
      },
    ],
    language: "pt",
    accountId: null,
    contactPersons: [{ id: person, name: "Rui Costa", kind: "person", roles: [], email: null, linked: false }],
    companies: [],
    notes: [],
  });
  expect(party!.createdAt).toBeInstanceOf(Date);
  expect((await readParty(memory.database, person))!.companies).toEqual([
    {
      id,
      name: "Hotel Sol",
      kind: "company",
      roles: ["client", "referrer"],
      email: "reservas@hotelsol.pt",
      linked: false,
    },
  ]);
});

test("refuses, keeping nothing, a value that isn't one", async () => {
  const before = await memory.database.selectFrom("party").select("id").execute();
  await expect(createParty(memory.database, { name: " ", kind: "person" })).rejects.toThrow("name-invalid");
  await expect(
    createParty(memory.database, { name: "Ana", kind: "person", emails: ["ana@example.com", "nope"] }),
  ).rejects.toThrow("email-invalid");
  await expect(
    createParty(memory.database, {
      name: "Ana",
      kind: "person",
      addresses: [
        { line1: "Rua 1", postalCode: "8000-100", locality: "Faro", countryCode: "PT", billing: true },
        { line1: "Rua 2", postalCode: "8000-100", locality: "Faro", countryCode: "PT", billing: true },
      ],
    }),
  ).rejects.toThrow("billing-address-invalid");
  expect(await memory.database.selectFrom("party").select("id").execute()).toEqual(before);
});

test("refuses a tax number another party has", async () => {
  await createParty(memory.database, {
    name: "Ana",
    kind: "person",
    taxNumber: { countryCode: "PT", value: "100000010" },
  });
  await expect(
    createParty(memory.database, {
      name: "Rita",
      kind: "person",
      taxNumber: { countryCode: "PT", value: "100000010" },
    }),
  ).rejects.toThrow("tax-number-taken");
});

test("refuses contact persons that aren't people, or for a party that isn't a company", async () => {
  const company = await createParty(memory.database, { name: "Loja", kind: "company" });
  const person = await createParty(memory.database, { name: "Rui", kind: "person" });
  await expect(
    createParty(memory.database, { name: "Hotel", kind: "company", contactPersonIds: [company] }),
  ).rejects.toThrow("contact-person-invalid");
  await expect(
    createParty(memory.database, { name: "Ana", kind: "person", contactPersonIds: [person] }),
  ).rejects.toThrow("contact-person-invalid");
});
