import { sql, type Kysely } from "kysely";
import { listReferences } from "@sharadox/party-web-library/reference-list";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";

/**
 * Deletes the addresses nothing points at any more (no party, and no other table of any library: a job, a warehouse,
 * an appointment), left behind when a party's address changed or the party went. Returns how many went. For a daily
 * maintenance job.
 *
 * @example
 * const deleted = await deleteUnusedAddresses(database);
 */
export async function deleteUnusedAddresses(database: Kysely<PartyDatabase>): Promise<number> {
  const references = [
    { schema: null, table: "party_address", column: "address_id" },
    ...(await listReferences(database, "address", ["address_line_2", "party_address"])),
  ];
  const { numDeletedRows } = await database
    .deleteFrom("address")
    .where((expression) =>
      expression.and(
        references.map(({ schema, table, column }) =>
          expression.not(
            expression.exists(
              sql`(select 1 from ${sql.table(schema ? `${schema}.${table}` : table)} where ${sql.ref(column)} = address.id)`,
            ),
          ),
        ),
      ),
    )
    .executeTakeFirstOrThrow();
  return Number(numDeletedRows);
}
