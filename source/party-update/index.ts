import type { Kysely } from "kysely";
import { inTransaction } from "@sharadox/party-web-library/database-transaction";
import { writePartyDetails } from "@sharadox/party-web-library/party-detail-write";
import { normalizePartyName } from "@sharadox/party-web-library/party-name-normalize";
import { PartyRefusal } from "@sharadox/party-web-library/party-refusal";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";
import type { PartyOptions } from "@sharadox/party-web-library/party-detail-write/type";
import type { PartyUpdate } from "@sharadox/party-web-library/party/type";

/**
 * Changes a party, all or nothing: whatever is given replaces what was there (a list as a whole; `null` removes the
 * tax number or the language), anything left out stays. An address that reads the same keeps its row; a changed one
 * gets a new row, so a job or an appointment that points at the old one keeps it. Throws
 * `PartyRefusal("party-missing")` when there is no such party, and the refusals of `writePartyDetails`.
 *
 * @example
 * await updateParty(database, { partyId, roles: ["client", "referrer"], emails: ["ana@example.com"] });
 */
export function updateParty(
  database: Kysely<PartyDatabase>,
  { partyId, name, ...details }: PartyUpdate,
  options: PartyOptions = {},
): Promise<void> {
  return inTransaction(database, async (transaction) => {
    const found = await transaction
      .selectFrom("party")
      .select("id")
      .where("id", "=", partyId)
      .forUpdate()
      .executeTakeFirst();
    if (!found) throw new PartyRefusal("party-missing");
    if (name !== undefined)
      await transaction
        .updateTable("party")
        .set({ name: normalizePartyName(name) })
        .where("id", "=", partyId)
        .execute();
    await writePartyDetails(transaction, partyId, details, options);
  });
}
