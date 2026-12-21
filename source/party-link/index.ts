import type { Kysely } from "kysely";
import { inTransaction } from "@sharadox/party-web-library/database-transaction";
import { PartyRefusal } from "@sharadox/party-web-library/party-refusal";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";

/**
 * Links a party to an Account (staff's choice; signing in links by email on its own, see `linkPartyOnSignIn`): the
 * person signed in as that Account then sees the party's quotations, jobs and payments. Linking the same pair again
 * changes nothing. Throws `PartyRefusal("party-missing")`, `"party-linked"` (the party has another Account) or
 * `"account-taken"` (the Account has another party).
 *
 * @example
 * await linkParty(database, { partyId, accountId });
 */
export function linkParty(
  database: Kysely<PartyDatabase>,
  { partyId, accountId }: { partyId: string; accountId: string },
): Promise<void> {
  return inTransaction(database, async (transaction) => {
    const party = await transaction
      .selectFrom("party")
      .select("id")
      .where("id", "=", partyId)
      .forUpdate()
      .executeTakeFirst();
    if (!party) throw new PartyRefusal("party-missing");
    const links = await transaction
      .selectFrom("party_account")
      .select(["party_id", "account_id"])
      .where((expression) =>
        expression.or([expression("party_id", "=", partyId), expression("account_id", "=", accountId)]),
      )
      .execute();
    if (links.some((link) => link.party_id === partyId && link.account_id === accountId)) return;
    if (links.some((link) => link.party_id === partyId)) throw new PartyRefusal("party-linked");
    if (links.length > 0) throw new PartyRefusal("account-taken");
    await transaction.insertInto("party_account").values({ party_id: partyId, account_id: accountId }).execute();
  });
}
