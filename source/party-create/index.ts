import type { Kysely } from "kysely";
import { inTransaction } from "@sharadox/party-web-library/database-transaction";
import { writePartyDetails } from "@sharadox/party-web-library/party-detail-write";
import { normalizePartyName } from "@sharadox/party-web-library/party-name-normalize";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";
import type { PartyOptions } from "@sharadox/party-web-library/party-detail-write/type";
import type { PartyInput } from "@sharadox/party-web-library/party/type";

/**
 * Creates a party (a client may exist long before it has an Account) with its kind and whatever details are given,
 * all or nothing, and returns its id. Values are checked and kept normalized (see `writePartyDetails`); a wrong one
 * throws a `PartyRefusal`.
 *
 * @example
 * const partyId = await createParty(database, {
 *   name: "Ana Silva",
 *   kind: "person",
 *   roles: ["client"],
 *   emails: ["ana@example.com"],
 *   telephones: ["912 345 678"],
 * }, { callingCode: "351" });
 */
export function createParty(
  database: Kysely<PartyDatabase>,
  { name, ...details }: PartyInput,
  options: PartyOptions = {},
): Promise<string> {
  return inTransaction(database, async (transaction) => {
    const { id } = await transaction
      .insertInto("party")
      .values({ name: normalizePartyName(name) })
      .returning("id")
      .executeTakeFirstOrThrow();
    await writePartyDetails(transaction, id, details, options);
    return id;
  });
}
