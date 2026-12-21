import { afterAll, beforeAll, expect, test } from "vitest";
import { inTransaction } from "@sharadox/party-web-library/database-transaction";
import { createTestPartyDatabase } from "@sharadox/party-web-library/test-party-database";
import type { TestPartyDatabase } from "@sharadox/party-web-library/test-party-database/type";

let memory: TestPartyDatabase;
beforeAll(async () => {
  memory = await createTestPartyDatabase();
});
afterAll(() => memory.close());

test("starts a transaction, or joins the one it is given", async () => {
  await inTransaction(memory.database, async (transaction) => {
    expect(transaction.isTransaction).toBe(true);
    await inTransaction(transaction, async (joined) => expect(joined).toBe(transaction));
  });
});
