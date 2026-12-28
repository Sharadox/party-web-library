import { sql, type Kysely } from "kysely";
import type { Reference } from "@sharadox/party-web-library/reference-list/type";

/**
 * Every single-column foreign key, in any schema, pointing at `table` (found through the search path, as the
 * library's own queries find it), except those of the tables of the same schema named in `excluded`: what other
 * libraries keep about a party or an address, without this library knowing them.
 *
 * @example
 * const references = await listReferences(database, "party", PARTY_TABLES);
 */
export async function listReferences<Schema>(
  database: Kysely<Schema>,
  table: "party" | "address",
  excluded: readonly string[],
): Promise<Reference[]> {
  const { rows } = await sql<Reference>`
    select source_schema.nspname as schema, source.relname as table, attribute.attname as column
    from pg_constraint key
    join pg_class source on source.oid = key.conrelid
    join pg_namespace source_schema on source_schema.oid = source.relnamespace
    join pg_attribute attribute on attribute.attrelid = key.conrelid and attribute.attnum = key.conkey[1]
    join pg_class target on target.oid = key.confrelid
    where key.contype = 'f' and key.confrelid = to_regclass(${table}) and cardinality(key.conkey) = 1
      and not (source.relnamespace = target.relnamespace and source.relname = any(${[...excluded]}))
    order by 1, 2, 3`.execute(database);
  return rows;
}
