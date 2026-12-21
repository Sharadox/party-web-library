import type { Kysely } from "kysely";
import { readAccountParty } from "@sharadox/party-web-library/account-party-read";
import { inTransaction } from "@sharadox/party-web-library/database-transaction";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";
import type { PartySignInLink, VerifiedEmailRead } from "@sharadox/party-web-library/party-sign-in-link/type";

/**
 * Links a signed-in Account to its party by email, for a client who existed before having an Account: the Account's
 * verified emails (proven by the account system's codes, so a match proves ownership; read through the injected
 * `readVerifiedEmails`, so this library doesn't depend on the account system) are compared, in lowercase, with the
 * emails of parties that have no Account yet. Exactly one such party is linked; several link none (`ambiguous`, for
 * staff to choose). An Account already linked costs one read. Call it on a signed-in Account's requests until it has
 * its party; the caller says what came of it (a Communication, a staff task).
 *
 * @example
 * const link = await linkPartyOnSignIn(database, {
 *   accountId: access.accountId,
 *   readVerifiedEmails: (accountId) => readVerifiedEmails(accountDatabase, accountId),
 * });
 * if (link.outcome === "linked") await sendYourWorkIsHere(access.accountId);
 */
export async function linkPartyOnSignIn(
  database: Kysely<PartyDatabase>,
  { accountId, readVerifiedEmails }: { accountId: string; readVerifiedEmails: VerifiedEmailRead },
): Promise<PartySignInLink> {
  const linked = await readAccountParty(database, accountId);
  if (linked) return { outcome: "already-linked", partyId: linked };
  const emails = [...new Set((await readVerifiedEmails(accountId)).map((email) => email.trim().toLowerCase()))];
  if (emails.length === 0) return { outcome: "none" };
  return inTransaction(database, async (transaction) => {
    const matches = await transaction
      .selectFrom("party_email")
      .select("party_email.party_id")
      .distinct()
      .where("party_email.address", "in", emails)
      .where((expression) =>
        expression.not(
          expression.exists(
            expression
              .selectFrom("party_account")
              .select("party_account.id")
              .whereRef("party_account.party_id", "=", "party_email.party_id"),
          ),
        ),
      )
      .orderBy("party_email.party_id")
      .execute();
    if (matches.length === 0) return { outcome: "none" };
    if (matches.length > 1) return { outcome: "ambiguous", partyIds: matches.map(({ party_id }) => party_id) };
    const partyId = matches[0]!.party_id;
    // Two sign-ins at once: the second finds the link made (a unique key either way) and changes nothing.
    const made = await transaction
      .insertInto("party_account")
      .values({ party_id: partyId, account_id: accountId })
      .onConflict((conflict) => conflict.doNothing())
      .returning("id")
      .executeTakeFirst();
    return made ? { outcome: "linked", partyId } : { outcome: "none" };
  });
}
