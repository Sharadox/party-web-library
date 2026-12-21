import { sql, type Kysely } from "kysely";
import { databaseErrorCode } from "@sharadox/party-web-library/database-error-code";
import { inTransaction } from "@sharadox/party-web-library/database-transaction";
import { writePartyDetails } from "@sharadox/party-web-library/party-detail-write";
import { PARTY_TABLES } from "@sharadox/party-web-library/party-migration";
import { readParty } from "@sharadox/party-web-library/party-read";
import { PartyRefusal } from "@sharadox/party-web-library/party-refusal";
import { listReferences } from "@sharadox/party-web-library/reference-list";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";

type Database = Kysely<PartyDatabase>;

/** The values of two lists, once each, the first list's first. */
const union = <Value>(first: Value[], second: Value[]) => [...new Set([...first, ...second])];

async function merge(database: Database, partyId: string, mergedPartyId: string) {
  const locked = await database
    .selectFrom("party")
    .select("id")
    .where("id", "in", [partyId, mergedPartyId])
    .forUpdate()
    .execute();
  if (locked.length < 2) throw new PartyRefusal("party-missing");
  const [kept, merged] = (await Promise.all([readParty(database, partyId), readParty(database, mergedPartyId)])) as [
    NonNullable<Awaited<ReturnType<typeof readParty>>>,
    NonNullable<Awaited<ReturnType<typeof readParty>>>,
  ];
  if (
    (kept.accountId && merged.accountId) ||
    (kept.taxNumber && merged.taxNumber) ||
    (kept.kind === "person" && merged.contactPersons.length > 0) ||
    (kept.kind === "company" && merged.companies.length > 0)
  )
    throw new PartyRefusal("merge-conflict");
  // What the merged party holds alone moves over; the kept party's own values win.
  await database.deleteFrom("party_tax_number").where("party_id", "=", mergedPartyId).execute();
  await writePartyDetails(database, partyId, {
    roles: union(kept.roles, merged.roles),
    emails: union(kept.emails, merged.emails),
    telephones: union(kept.telephones, merged.telephones),
    ...(kept.taxNumber ? {} : { taxNumber: merged.taxNumber }),
    ...(kept.language ? {} : { language: merged.language }),
  });
  const billing = merged.addresses.find((address) => address.billing);
  await database.deleteFrom("party_billing_address").where("party_id", "=", mergedPartyId).execute();
  await database
    .updateTable("party_address")
    .set({ party_id: partyId })
    .where("party_id", "=", mergedPartyId)
    .execute();
  if (billing && !kept.addresses.some((address) => address.billing))
    await database.insertInto("party_billing_address").values({ party_id: partyId, address_id: billing.id }).execute();
  await database.updateTable("party_note").set({ party_id: partyId }).where("party_id", "=", mergedPartyId).execute();
  await database
    .updateTable("party_account")
    .set({ party_id: partyId })
    .where("party_id", "=", mergedPartyId)
    .execute();
  // A link between the two can't be: a person and a company would merge, which the kinds' check refused.
  const people = merged.contactPersons.map(({ id }) => id);
  const companies = merged.companies.map(({ id }) => id);
  if (people.length > 0)
    await database
      .insertInto("party_contact_person")
      .values(people.map((id) => ({ company_party_id: partyId, person_party_id: id })))
      .onConflict((conflict) => conflict.columns(["company_party_id", "person_party_id"]).doNothing())
      .execute();
  if (companies.length > 0)
    await database
      .insertInto("party_contact_person")
      .values(companies.map((id) => ({ company_party_id: id, person_party_id: partyId })))
      .onConflict((conflict) => conflict.columns(["company_party_id", "person_party_id"]).doNothing())
      .execute();
  // Whatever other libraries keep about the merged party (jobs, orders, payments) becomes the kept party's.
  for (const { schema, table, column } of await listReferences(database, "party", PARTY_TABLES))
    await sql`update ${sql.table(`${schema}.${table}`)} set ${sql.ref(column)} = ${partyId}
      where ${sql.ref(column)} = ${mergedPartyId}`.execute(database);
  await database.deleteFrom("party").where("id", "=", mergedPartyId).execute();
}

/**
 * Merges a party into another (the same client entered twice), all or nothing: the merged party's roles, emails,
 * telephones, addresses, notes, contact persons and companies join the kept party's; its tax number, language,
 * billing address and Account link move over when the kept party has none; and whatever other libraries keep about it
 * (every foreign key to `party`, in any schema) points at the kept party. Then the merged party is deleted. Throws
 * `PartyRefusal("merge-same")`, `"party-missing"`, or `"merge-conflict"` when the two can't become one (each linked
 * to an Account, each with a tax number, contact persons the kept party's kind can't hold, or another table holding
 * both once where it may hold one).
 *
 * @example
 * await mergeParties(database, { partyId: keptId, mergedPartyId: duplicateId });
 */
export async function mergeParties(
  database: Database,
  { partyId, mergedPartyId }: { partyId: string; mergedPartyId: string },
): Promise<void> {
  if (partyId === mergedPartyId) throw new PartyRefusal("merge-same");
  try {
    await inTransaction(database, (transaction) => merge(transaction, partyId, mergedPartyId));
  } catch (error) {
    if (databaseErrorCode(error) === "23505") throw new PartyRefusal("merge-conflict");
    throw error;
  }
}
