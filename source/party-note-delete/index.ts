import type { Kysely } from "kysely";
import { PartyRefusal } from "@sharadox/party-web-library/party-refusal";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";

/**
 * Deletes one of a party's notes. Throws `PartyRefusal("note-missing")` when that party has no such note.
 *
 * @example
 * await deletePartyNote(database, { partyId, noteId });
 */
export async function deletePartyNote(
  database: Kysely<PartyDatabase>,
  { partyId, noteId }: { partyId: string; noteId: string },
): Promise<void> {
  const { numDeletedRows } = await database
    .deleteFrom("party_note")
    .where("id", "=", noteId)
    .where("party_id", "=", partyId)
    .executeTakeFirstOrThrow();
  if (numDeletedRows === 0n) throw new PartyRefusal("note-missing");
}
