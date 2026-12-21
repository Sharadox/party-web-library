import type { MemoryDatabase } from "@sharadox/database-web-library/memory-database/type";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";

/** A migrated parties' database in memory, with stand-ins for the account system's tables. */
export interface TestPartyDatabase extends MemoryDatabase<PartyDatabase> {
  /** Adds a row to the stand-in `account.account`, returning its id. */
  createAccount: () => Promise<string>;
  /** Adds a row to the stand-in `account.application_account` (whoever acts, for the audit columns), returning its id. */
  createActor: () => Promise<string>;
  /** Deletes a stand-in account (its party link goes with it). */
  deleteAccount: (accountId: string) => Promise<void>;
}
