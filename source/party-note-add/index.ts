import type { Kysely } from "kysely";
import { PARTY_NOTE_MAXIMUM_LENGTH } from "@sharadox/party-web-library/party";
import { databaseErrorCode } from "@sharadox/database-web-library/database-error-code";
import { PartyRefusal } from "@sharadox/party-web-library/party-refusal";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";

/**
 * Adds a note to a party (who wrote it is the transaction's actor, in `created_by`) and returns its id. Throws
 * `PartyRefusal("note-invalid")` for an empty note or one over 10,000 characters, and `"party-missing"`.
 *
 * @example
 * const noteId = await addPartyNote(database, { partyId, text: "Prefers mornings for deliveries." });
 */
export async function addPartyNote(
  database: Kysely<PartyDatabase>,
  { partyId, text }: { partyId: string; text: string },
): Promise<string> {
  const note = text.trim();
  if (note.length === 0 || note.length > PARTY_NOTE_MAXIMUM_LENGTH) throw new PartyRefusal("note-invalid");
  try {
    const { id } = await database
      .insertInto("party_note")
      .values({ party_id: partyId, text: note })
      .returning("id")
      .executeTakeFirstOrThrow();
    return id;
  } catch (error) {
    if (databaseErrorCode(error) === "23503") throw new PartyRefusal("party-missing");
    throw error;
  }
}
