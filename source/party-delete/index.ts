import type { Kysely } from "kysely";
import { databaseErrorCode } from "@sharadox/party-web-library/database-error-code";
import { inTransaction } from "@sharadox/party-web-library/database-transaction";
import { PartyRefusal } from "@sharadox/party-web-library/party-refusal";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";

/**
 * Deletes a party with everything it holds (its emails, telephones, notes, roles, Account link; its addresses wait for
 * `deleteUnusedAddresses`). Throws `PartyRefusal("party-missing")` when there is none, and `"party-in-use"` while
 * something else still needs it (a job or an order whose key restricts it): those go first.
 *
 * @example
 * await deleteParty(database, partyId);
 */
export async function deleteParty(database: Kysely<PartyDatabase>, partyId: string): Promise<void> {
  try {
    const { numDeletedRows } = await inTransaction(database, (transaction) =>
      transaction.deleteFrom("party").where("id", "=", partyId).executeTakeFirstOrThrow(),
    );
    if (numDeletedRows === 0n) throw new PartyRefusal("party-missing");
  } catch (error) {
    // A key that restricts the delete (23001), or one with no action (23503).
    if (["23001", "23503"].includes(databaseErrorCode(error) ?? "")) throw new PartyRefusal("party-in-use");
    throw error;
  }
}
