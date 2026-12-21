import { PARTY_ROLES } from "@sharadox/party-web-library/party";
import type { PartyFormUpdate } from "@sharadox/party-web-library/party-form-read/type";
import type { Party, PartyAddressInput, PartyInput, PartyRole } from "@sharadox/party-web-library/party/type";

/** A field's text, trimmed ("" when missing). */
const field = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

/** A text area's lines, trimmed, without the empty ones. */
const lines = (form: FormData, name: string) =>
  field(form, name)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

/** The address typed in the form, if any part of it was. */
function readAddress(form: FormData): PartyAddressInput | undefined {
  const [line1, line2, postalCode, locality] = ["line-1", "line-2", "postal-code", "locality"].map((name) =>
    field(form, name),
  ) as [string, string, string, string];
  if (!line1 && !line2 && !postalCode && !locality) return undefined;
  return {
    line1,
    ...(line2 ? { line2 } : {}),
    postalCode,
    locality,
    countryCode: field(form, "country"),
    billing: form.get("billing") === "on",
  };
}

/** The values a new party and a change share. */
function readShared(form: FormData) {
  const taxNumber = field(form, "tax-number");
  const language = field(form, "language");
  return {
    name: field(form, "name"),
    kind: field(form, "kind") === "company" ? ("company" as const) : ("person" as const),
    roles: form.getAll("role").filter((role): role is PartyRole => PARTY_ROLES.includes(role as PartyRole)),
    emails: lines(form, "emails"),
    telephones: lines(form, "telephones"),
    taxNumber: taxNumber ? { countryCode: field(form, "tax-country"), value: taxNumber } : null,
    language: language || null,
    address: readAddress(form),
  };
}

/**
 * A new party from `PartyFields`' form (the server checks every value).
 *
 * @example
 * const input = readPartyForm(new FormData(form));
 */
export function readPartyForm(form: FormData): PartyInput {
  const { taxNumber, language, address, ...shared } = readShared(form);
  return {
    ...shared,
    ...(taxNumber ? { taxNumber } : {}),
    ...(address ? { addresses: [address] } : {}),
    ...(language ? { language } : {}),
  };
}

/**
 * A change to a party from `PartyFields`' form: what the form holds replaces what was there (an empty tax number or
 * language removes it); the address the form edits is the party's first, and its other addresses stay (one marked
 * billing in the form takes the mark from them).
 *
 * @example
 * const update = readPartyUpdate(new FormData(form), party);
 */
export function readPartyUpdate(form: FormData, party: Party): PartyFormUpdate {
  const { address, ...shared } = readShared(form);
  const others = party.addresses.slice(1).map(({ line1, line2, postalCode, locality, countryCode, billing }) => ({
    line1,
    ...(line2 === undefined ? {} : { line2 }),
    postalCode,
    locality,
    countryCode,
    billing: billing && !address?.billing,
  }));
  return { partyId: party.id, ...shared, addresses: address ? [address, ...others] : others };
}
