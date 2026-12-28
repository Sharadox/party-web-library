import { afterAll, beforeAll, expect, test } from "vitest";
import { createPartyOperations } from "@sharadox/party-web-library/party-operation";
import { createTestPartyDatabase } from "@sharadox/party-web-library/test-party-database";
import type { TestPartyDatabase } from "@sharadox/party-web-library/test-party-database/type";
import type { PartyOperation } from "@sharadox/party-web-library/party-operation/type";

let memory: TestPartyDatabase;
beforeAll(async () => {
  memory = await createTestPartyDatabase();
});
afterAll(() => memory.close());

const operations = createPartyOperations({ callingCode: "351" });

/** Calls an operation as an API would: the JSON body parsed by its input, the answer checked by its output. */
async function call(name: keyof typeof operations, body: unknown) {
  const operation = operations[name] as unknown as PartyOperation;
  const answer = await operation.run(memory.database, operation.input.parse(body));
  return operation.output.parse(answer);
}

test("declares every operation once, named after its key, with its way and words", () => {
  expect(Object.keys(operations)).toEqual([
    "party-list",
    "party-read",
    "party-create",
    "party-update",
    "party-delete",
    "party-link",
    "party-unlink",
    "party-merge",
    "party-note-add",
    "party-note-delete",
  ]);
  for (const [key, operation] of Object.entries(operations)) {
    expect(operation.name).toBe(key);
    expect(["create", "read", "write", "delete"]).toContain(operation.way);
    expect(operation.description.length).toBeGreaterThan(10);
  }
});

test("runs every operation as an agent would", async () => {
  const { partyId } = (await call("party-create", {
    name: "Ana Silva",
    kind: "person",
    roles: ["client"],
    emails: ["ana@example.com"],
    telephones: ["912 345 678"],
  })) as { partyId: string };
  const { partyId: duplicate } = (await call("party-create", {
    name: "Ana S.",
    kind: "person",
    roles: ["referrer"],
  })) as {
    partyId: string;
  };
  expect(await call("party-update", { partyId, language: "pt", taxNumber: null })).toBeNull();
  const read = (await call("party-read", { partyId })) as { telephones: string[]; language: string };
  expect(read).toMatchObject({ telephones: ["+351912345678"], language: "pt" });
  const accountId = await memory.createAccount();
  expect(await call("party-link", { partyId, accountId })).toBeNull();
  expect(await call("party-unlink", { partyId })).toBeNull();
  const { noteId } = (await call("party-note-add", { partyId, text: "Hello." })) as { noteId: string };
  expect(await call("party-note-delete", { partyId, noteId })).toBeNull();
  expect(await call("party-merge", { partyId, mergedPartyId: duplicate })).toBeNull();
  const page = (await call("party-list", { role: "referrer", limit: 10, cursor: null })) as { items: { id: string }[] };
  expect(page.items.map(({ id }) => id)).toEqual([partyId]);
  expect(await call("party-delete", { partyId })).toBeNull();
  await expect(call("party-read", { partyId })).rejects.toThrow("party-missing");
});

test("refuses input that isn't shaped right before anything runs", () => {
  expect(operations["party-create"].input.safeParse({ name: "Ana", kind: "robot" }).success).toBe(false);
  expect(operations["party-list"].input.safeParse({ cursor: "not a cursor!" }).success).toBe(false);
  expect(operations["party-read"].input.safeParse({ partyId: "1" }).success).toBe(false);
});
