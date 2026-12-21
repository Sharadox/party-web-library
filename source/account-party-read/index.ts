import type { Kysely } from "kysely";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";

/**
 * The id of the party linked to an Account, or null: what a client's own pages are scoped to.
 *
 * @example
 * const partyId = await readAccountParty(database, access.accountId);
 */
export async function readAccountParty(database: Kysely<PartyDatabase>, accountId: string): Promise<string | null> {
  const link = await database
    .selectFrom("party_account")
    .select("party_id")
    .where("account_id", "=", accountId)
    .executeTakeFirst();
  return link?.party_id ?? null;
}
