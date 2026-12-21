import { afterAll, beforeAll, expect, test } from "vitest";
import { createParty } from "@sharadox/party-web-library/party-create";
import { addPartyNote } from "@sharadox/party-web-library/party-note-add";
import { deletePartyNote } from "@sharadox/party-web-library/party-note-delete";
import { readParty } from "@sharadox/party-web-library/party-read";
import { createTestPartyDatabase } from "@sharadox/party-web-library/test-party-database";
import type { TestPartyDatabase } from "@sharadox/party-web-library/test-party-database/type";

let memory: TestPartyDatabase;
beforeAll(async () => {
  memory = await createTestPartyDatabase();
});
afterAll(() => memory.close());

const MISSING = "01900000-0000-7000-8000-000000000000";

test("adds a trimmed note and deletes it", async () => {
  const partyId = await createParty(memory.database, { name: "Ana", kind: "person" });
  const noteId = await addPartyNote(memory.database, { partyId, text: "  Prefers mornings. " });
  expect((await readParty(memory.database, partyId))!.notes.map(({ id, text }) => [id, text])).toEqual([
    [noteId, "Prefers mornings."],
  ]);
  await expect(deletePartyNote(memory.database, { partyId: MISSING, noteId })).rejects.toThrow("note-missing");
  await deletePartyNote(memory.database, { partyId, noteId });
  await expect(deletePartyNote(memory.database, { partyId, noteId })).rejects.toThrow("note-missing");
});

test("refuses an empty or overlong note, or a party that isn't there", async () => {
  const partyId = await createParty(memory.database, { name: "Rui", kind: "person" });
  await expect(addPartyNote(memory.database, { partyId, text: "  " })).rejects.toThrow("note-invalid");
  await expect(addPartyNote(memory.database, { partyId, text: "a".repeat(10_001) })).rejects.toThrow("note-invalid");
  await expect(addPartyNote(memory.database, { partyId: MISSING, text: "Hello." })).rejects.toThrow("party-missing");
  await expect(addPartyNote(memory.database, { partyId: "not an id", text: "Hello." })).rejects.toThrow(
    "invalid input syntax for type uuid",
  );
});
