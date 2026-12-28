/** Where party-web-library's tables go, and what they reference outside it. */
export interface PartyMigrationOptions {
  /** The schema of the tables (`platform` by default). */
  schema?: string;
  /** The accounts' table, which `party_account` references (`account.account` by default). */
  accountTable?: string;
  /** The table of whoever acts, which the audit columns reference (`account.application_account` by default). */
  actorTable?: string;
}
