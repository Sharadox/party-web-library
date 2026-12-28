import type { Kysely } from "kysely";
import { normalizeAddress, type NormalizedAddress } from "@sharadox/party-web-library/address-normalize";
import { normalizeEmail } from "@sharadox/party-web-library/email-normalize";
import { normalizeLanguage } from "@sharadox/party-web-library/language-normalize";
import { PartyRefusal } from "@sharadox/party-web-library/party-refusal";
import { normalizeTaxNumber } from "@sharadox/party-web-library/tax-number-normalize";
import { normalizeTelephone } from "@sharadox/party-web-library/telephone-normalize";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";
import type { PartyDetails, PartyOptions } from "@sharadox/party-web-library/party-detail-write/type";
import type { PartyKind, PartyRole, TaxNumber } from "@sharadox/party-web-library/party/type";

type Database = Kysely<PartyDatabase>;

/** Each role's table. */
const ROLE_TABLES = {
  client: "party_client",
  supplier: "party_supplier",
  referrer: "party_referrer",
} as const satisfies Record<PartyRole, keyof PartyDatabase>;

/** The values of a list, once each, in their first order. */
const once = (values: string[]) => [...new Set(values)];

/** Whether a party is a company joined to people, or a person joined to companies. */
async function hasLinks(database: Database, partyId: string, as: "company" | "person"): Promise<boolean> {
  const column = as === "company" ? "company_party_id" : "person_party_id";
  return (
    (await database.selectFrom("party_contact_person").select("id").where(column, "=", partyId).executeTakeFirst()) !==
    undefined
  );
}

async function writeKind(database: Database, partyId: string, kind: PartyKind, contactPersonIds?: string[]) {
  const [own, other] =
    kind === "person" ? (["party_person", "party_company"] as const) : (["party_company", "party_person"] as const);
  const switching =
    (await database.selectFrom(other).select("id").where("party_id", "=", partyId).executeTakeFirst()) !== undefined;
  if (!switching) {
    await database
      .insertInto(own)
      .values({ party_id: partyId })
      .onConflict((conflict) => conflict.doNothing())
      .execute();
    return;
  }
  const keepsPeople = contactPersonIds ? contactPersonIds.length > 0 : await hasLinks(database, partyId, "company");
  if (kind === "person" && keepsPeople) throw new PartyRefusal("contact-person-invalid");
  if (kind === "company" && (await hasLinks(database, partyId, "person")))
    throw new PartyRefusal("contact-person-invalid");
  await database.deleteFrom(other).where("party_id", "=", partyId).execute();
  await database.insertInto(own).values({ party_id: partyId }).execute();
}

async function writeRoles(database: Database, partyId: string, roles: PartyRole[]) {
  for (const [role, table] of Object.entries(ROLE_TABLES) as [PartyRole, (typeof ROLE_TABLES)[PartyRole]][]) {
    if (roles.includes(role))
      await database
        .insertInto(table)
        .values({ party_id: partyId })
        .onConflict((conflict) => conflict.doNothing())
        .execute();
    else await database.deleteFrom(table).where("party_id", "=", partyId).execute();
  }
}

async function writeTaxNumber(database: Database, partyId: string, taxNumber: TaxNumber | null) {
  if (taxNumber === null) {
    await database.deleteFrom("party_tax_number").where("party_id", "=", partyId).execute();
    return;
  }
  const { countryCode, value } = normalizeTaxNumber(taxNumber);
  const holder = await database
    .selectFrom("party_tax_number")
    .select("party_id")
    .where("country_code", "=", countryCode)
    .where("value", "=", value)
    .executeTakeFirst();
  if (holder && holder.party_id !== partyId) throw new PartyRefusal("tax-number-taken");
  await database
    .insertInto("party_tax_number")
    .values({ party_id: partyId, country_code: countryCode, value })
    .onConflict((conflict) => conflict.column("party_id").doUpdateSet({ country_code: countryCode, value }))
    .execute();
}

async function writeEmails(database: Database, partyId: string, emails: string[]) {
  const addresses = once(emails.map(normalizeEmail));
  const deleting = database.deleteFrom("party_email").where("party_id", "=", partyId);
  await (addresses.length > 0 ? deleting.where("address", "not in", addresses) : deleting).execute();
  if (addresses.length === 0) return;
  await database
    .insertInto("party_email")
    .values(addresses.map((address) => ({ party_id: partyId, address })))
    .onConflict((conflict) => conflict.columns(["party_id", "address"]).doNothing())
    .execute();
  const main = await database
    .selectFrom("party_email")
    .select("id")
    .where("party_id", "=", partyId)
    .where("address", "=", addresses[0]!)
    .executeTakeFirstOrThrow();
  await database
    .insertInto("party_email_main")
    .values({ party_id: partyId, party_email_id: main.id })
    .onConflict((conflict) => conflict.column("party_id").doUpdateSet({ party_email_id: main.id }))
    .execute();
}

async function writeTelephones(database: Database, partyId: string, telephones: string[], options: PartyOptions) {
  const values = once(telephones.map((telephone) => normalizeTelephone(telephone, options)));
  const deleting = database.deleteFrom("party_telephone").where("party_id", "=", partyId);
  await (values.length > 0 ? deleting.where("value", "not in", values) : deleting).execute();
  if (values.length === 0) return;
  await database
    .insertInto("party_telephone")
    .values(values.map((value) => ({ party_id: partyId, value })))
    .onConflict((conflict) => conflict.columns(["party_id", "value"]).doNothing())
    .execute();
}

/** Whether a stored address reads the same as a typed one. */
const same = (
  stored: { line_1: string; line_2: string | null; postal_code: string; locality: string; country_code: string },
  typed: NormalizedAddress,
) =>
  stored.line_1 === typed.line1 &&
  stored.line_2 === (typed.line2 ?? null) &&
  stored.postal_code === typed.postalCode &&
  stored.locality === typed.locality &&
  stored.country_code === typed.countryCode;

async function writeAddresses(database: Database, partyId: string, addresses: NormalizedAddress[]) {
  if (addresses.filter(({ billing }) => billing).length > 1) throw new PartyRefusal("billing-address-invalid");
  const stored = await database
    .selectFrom("party_address")
    .innerJoin("address", "address.id", "party_address.address_id")
    .leftJoin("address_line_2", "address_line_2.address_id", "address.id")
    .select([
      "address.id",
      "address.line_1",
      "address_line_2.value as line_2",
      "address.postal_code",
      "address.locality",
      "address.country_code",
    ])
    .where("party_address.party_id", "=", partyId)
    .execute();
  const kept = new Set<string>();
  let billingId: string | undefined;
  for (const address of addresses) {
    // An address that reads the same keeps its row; a changed one gets a new row (others may point at the old one).
    let id = stored.find((row) => !kept.has(row.id) && same(row, address))?.id;
    if (!id) {
      ({ id } = await database
        .insertInto("address")
        .values({
          line_1: address.line1,
          postal_code: address.postalCode,
          locality: address.locality,
          country_code: address.countryCode,
        })
        .returning("id")
        .executeTakeFirstOrThrow());
      if (address.line2)
        await database.insertInto("address_line_2").values({ address_id: id, value: address.line2 }).execute();
      await database.insertInto("party_address").values({ party_id: partyId, address_id: id }).execute();
    }
    kept.add(id);
    if (address.billing) billingId = id;
  }
  const leaving = database.deleteFrom("party_address").where("party_id", "=", partyId);
  await (kept.size > 0 ? leaving.where("address_id", "not in", [...kept]) : leaving).execute();
  await database.deleteFrom("party_billing_address").where("party_id", "=", partyId).execute();
  if (billingId)
    await database.insertInto("party_billing_address").values({ party_id: partyId, address_id: billingId }).execute();
}

async function writeLanguage(database: Database, partyId: string, language: string | null) {
  if (language === null) {
    await database.deleteFrom("party_language").where("party_id", "=", partyId).execute();
    return;
  }
  const identifier = normalizeLanguage(language);
  await database
    .insertInto("party_language")
    .values({ party_id: partyId, language_identifier: identifier })
    .onConflict((conflict) => conflict.column("party_id").doUpdateSet({ language_identifier: identifier }))
    .execute();
}

async function writeContactPersons(database: Database, partyId: string, contactPersonIds: string[]) {
  const ids = once(contactPersonIds);
  const deleting = database.deleteFrom("party_contact_person").where("company_party_id", "=", partyId);
  if (ids.length === 0) {
    await deleting.execute();
    return;
  }
  const company = await database
    .selectFrom("party_company")
    .select("id")
    .where("party_id", "=", partyId)
    .executeTakeFirst();
  const people = await database.selectFrom("party_person").select("party_id").where("party_id", "in", ids).execute();
  if (!company || people.length !== ids.length) throw new PartyRefusal("contact-person-invalid");
  await deleting.where("person_party_id", "not in", ids).execute();
  await database
    .insertInto("party_contact_person")
    .values(ids.map((id) => ({ company_party_id: partyId, person_party_id: id })))
    .onConflict((conflict) => conflict.columns(["company_party_id", "person_party_id"]).doNothing())
    .execute();
}

/**
 * Writes a party's details, each one given replacing what was there (a list as a whole; `null` removes a value), in
 * the transaction it is given: the kind (refused when a switch would leave contact persons wrong), roles, tax number
 * (refused when another party has it), emails (the first the main one), telephones, addresses (one that reads the same
 * keeps its row; at most one billing address), language and, for a company, its contact persons. Every value is
 * checked first and refused with a `PartyRefusal`.
 *
 * @example
 * await writePartyDetails(transaction, partyId, { roles: ["client"], emails: ["ana@example.com"] });
 */
export async function writePartyDetails(
  database: Database,
  partyId: string,
  details: PartyDetails,
  options: PartyOptions = {},
): Promise<void> {
  // Run in a transaction, a wrong value refuses the whole change; addresses are all checked before any is written.
  const addresses = details.addresses?.map(normalizeAddress);
  if (details.kind) await writeKind(database, partyId, details.kind, details.contactPersonIds);
  if (details.roles) await writeRoles(database, partyId, details.roles);
  if (details.taxNumber !== undefined) await writeTaxNumber(database, partyId, details.taxNumber);
  if (details.emails) await writeEmails(database, partyId, details.emails);
  if (details.telephones) await writeTelephones(database, partyId, details.telephones, options);
  if (addresses) await writeAddresses(database, partyId, addresses);
  if (details.language !== undefined) await writeLanguage(database, partyId, details.language);
  if (details.contactPersonIds) await writeContactPersons(database, partyId, details.contactPersonIds);
}
