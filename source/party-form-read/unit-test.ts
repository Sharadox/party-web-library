import { expect, test } from "vitest";
import { readPartyForm, readPartyUpdate } from "@sharadox/party-web-library/party-form-read";
import type { Party } from "@sharadox/party-web-library/party/type";

const form = (entries: [string, string][]) => {
  const data = new FormData();
  for (const [key, value] of entries) data.append(key, value);
  return data;
};

const FULL: [string, string][] = [
  ["name", "Hotel Sol"],
  ["kind", "company"],
  ["role", "client"],
  ["role", "referrer"],
  ["emails", " reservas@hotelsol.pt \n\n geral@hotelsol.pt"],
  ["telephones", "289 000 000\r\n"],
  ["tax-country", "PT"],
  ["tax-number", "501964843"],
  ["line-1", "Rua do Sol 1"],
  ["line-2", "Loja B"],
  ["postal-code", "8135-000"],
  ["locality", "Almancil"],
  ["country", "PT"],
  ["billing", "on"],
  ["language", "pt"],
];

test("reads a new party from the form's fields", () => {
  expect(readPartyForm(form(FULL))).toEqual({
    name: "Hotel Sol",
    kind: "company",
    roles: ["client", "referrer"],
    emails: ["reservas@hotelsol.pt", "geral@hotelsol.pt"],
    telephones: ["289 000 000"],
    taxNumber: { countryCode: "PT", value: "501964843" },
    addresses: [
      {
        line1: "Rua do Sol 1",
        line2: "Loja B",
        postalCode: "8135-000",
        locality: "Almancil",
        countryCode: "PT",
        billing: true,
      },
    ],
    language: "pt",
  });
});

test("leaves out what is empty, and reads a person by default", () => {
  expect(
    readPartyForm(
      form([
        ["name", "Ana"],
        ["country", "PT"],
        ["tax-country", "PT"],
      ]),
    ),
  ).toEqual({
    name: "Ana",
    kind: "person",
    roles: [],
    emails: [],
    telephones: [],
  });
});

test("reads a change: empty values remove, the first address is the one edited and the others stay", () => {
  const party = {
    id: "p",
    addresses: [
      { id: "a", line1: "Old", postalCode: "8000-100", locality: "Faro", countryCode: "PT", billing: false },
      {
        id: "b",
        line1: "Other",
        line2: "Back",
        postalCode: "8000-200",
        locality: "Faro",
        countryCode: "PT",
        billing: true,
      },
      { id: "c", line1: "Third", postalCode: "8000-300", locality: "Faro", countryCode: "PT", billing: false },
    ],
  } as Party;
  expect(readPartyUpdate(form(FULL), party)).toMatchObject({
    partyId: "p",
    addresses: [
      { line1: "Rua do Sol 1", billing: true },
      { line1: "Other", line2: "Back", postalCode: "8000-200", locality: "Faro", countryCode: "PT", billing: false },
      { line1: "Third", postalCode: "8000-300", locality: "Faro", countryCode: "PT", billing: false },
    ],
  });
  expect(readPartyUpdate(form([["name", "Ana"]]), party)).toMatchObject({
    taxNumber: null,
    language: null,
    addresses: [
      { line1: "Other", billing: true },
      { line1: "Third", billing: false },
    ],
  });
  expect(readPartyUpdate(form([["name", "Ana"]]), { ...party, addresses: [] })).toMatchObject({ addresses: [] });
  const typed = form([
    ["name", "Ana"],
    ["line-1", "Rua 9"],
    ["postal-code", "8000-100"],
    ["locality", "Faro"],
    ["country", "PT"],
  ]);
  expect(readPartyForm(typed).addresses).toEqual([
    { line1: "Rua 9", postalCode: "8000-100", locality: "Faro", countryCode: "PT", billing: false },
  ]);
});
