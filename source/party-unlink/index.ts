import type { Kysely } from "kysely";
import { PartyRefusal } from "@sharadox/party-web-library/party-refusal";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";

/**
 * Takes a party's Account link away (the party and the Account both stay); a party without one changes nothing.
 * Throws `PartyRefusal("party-missing")` when there is no such party.
 *
 * @example
 * await unlinkParty(database, partyId);
 */
export async function unlinkParty(database: Kysely<PartyDatabase>, partyId: string): Promise<void> {
  const party = await database.selectFrom("party").select("id").where("id", "=", partyId).executeTakeFirst();
  if (!party) throw new PartyRefusal("party-missing");
  await database.deleteFrom("party_account").where("party_id", "=", partyId).execute();
}
