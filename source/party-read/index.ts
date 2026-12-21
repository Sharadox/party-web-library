import type { Kysely } from "kysely";
import { selectPartySummaries, toPartySummary } from "@sharadox/party-web-library/party-summary-select";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";
import type { Party } from "@sharadox/party-web-library/party/type";

/**
 * A party with everything it holds (`Party`), or null when there is none with that id: its kind and roles, tax number,
 * emails (the main one first), telephones, addresses (with the billing one marked), language, linked Account,
 * contact persons or companies, and notes (newest first).
 *
 * @example
 * const party = await readParty(database, partyId);
 */
export async function readParty(database: Kysely<PartyDatabase>, partyId: string): Promise<Party | null> {
  const summary = await selectPartySummaries(database).where("party.id", "=", partyId).executeTakeFirst();
  if (!summary) return null;
  const [party, taxNumber, emails, telephones, addresses, language, account, contactPersons, companies, notes] =
    await Promise.all([
      database.selectFrom("party").select("created_at").where("id", "=", partyId).executeTakeFirstOrThrow(),
      database
        .selectFrom("party_tax_number")
        .select(["country_code", "value"])
        .where("party_id", "=", partyId)
        .executeTakeFirst(),
      database
        .selectFrom("party_email")
        .leftJoin("party_email_main", "party_email_main.party_email_id", "party_email.id")
        .select(["party_email.address", "party_email_main.id as main"])
        .where("party_email.party_id", "=", partyId)
        .orderBy("party_email.id")
        .execute(),
      database.selectFrom("party_telephone").select("value").where("party_id", "=", partyId).orderBy("id").execute(),
      database
        .selectFrom("party_address")
        .innerJoin("address", "address.id", "party_address.address_id")
        .leftJoin("address_line_2", "address_line_2.address_id", "address.id")
        .leftJoin("party_billing_address", "party_billing_address.address_id", "address.id")
        .select([
          "address.id",
          "address.line_1",
          "address_line_2.value as line_2",
          "address.postal_code",
          "address.locality",
          "address.country_code",
          "party_billing_address.id as billing",
        ])
        .where("party_address.party_id", "=", partyId)
        .orderBy("party_address.id")
        .execute(),
      database
        .selectFrom("party_language")
        .select("language_identifier")
        .where("party_id", "=", partyId)
        .executeTakeFirst(),
      database.selectFrom("party_account").select("account_id").where("party_id", "=", partyId).executeTakeFirst(),
      selectPartySummaries(database)
        .innerJoin("party_contact_person", "party_contact_person.person_party_id", "party.id")
        .where("party_contact_person.company_party_id", "=", partyId)
        .orderBy("party.name")
        .orderBy("party.id")
        .execute(),
      selectPartySummaries(database)
        .innerJoin("party_contact_person", "party_contact_person.company_party_id", "party.id")
        .where("party_contact_person.person_party_id", "=", partyId)
        .orderBy("party.name")
        .orderBy("party.id")
        .execute(),
      database
        .selectFrom("party_note")
        .select(["id", "text", "created_at", "created_by"])
        .where("party_id", "=", partyId)
        .orderBy("id", "desc")
        .execute(),
    ]);
  const { kind, roles, name } = toPartySummary(summary);
  return {
    id: partyId,
    name,
    kind,
    roles,
    taxNumber: taxNumber ? { countryCode: taxNumber.country_code, value: taxNumber.value } : null,
    emails: [...emails.filter(({ main }) => main), ...emails.filter(({ main }) => !main)].map(({ address }) => address),
    telephones: telephones.map(({ value }) => value),
    addresses: addresses.map((address) => ({
      id: address.id,
      line1: address.line_1,
      ...(address.line_2 === null ? {} : { line2: address.line_2 }),
      postalCode: address.postal_code,
      locality: address.locality,
      countryCode: address.country_code,
      billing: address.billing !== null,
    })),
    language: language?.language_identifier ?? null,
    accountId: account?.account_id ?? null,
    contactPersons: contactPersons.map(toPartySummary),
    companies: companies.map(toPartySummary),
    notes: notes.map((note) => ({
      id: note.id,
      text: note.text,
      createdAt: note.created_at,
      createdBy: note.created_by,
    })),
    createdAt: party.created_at,
  };
}
