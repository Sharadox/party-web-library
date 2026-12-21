import { sql, type Kysely } from "kysely";
import { readPage } from "@sharadox/interface-web-library/page";
import { selectPartySummaries, toPartySummary } from "@sharadox/party-web-library/party-summary-select";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";
import type { PartyListInput } from "@sharadox/party-web-library/party-list/type";
import type { PartySummary } from "@sharadox/party-web-library/party/type";

/** Each role's table. */
const ROLE_TABLES = { client: "party_client", supplier: "party_supplier", referrer: "party_referrer" } as const;

/** A text for `like` that matches itself only (its `%`, `_` and `\` escaped). */
const literal = (text: string) => text.replace(/[\\%_]/g, (character) => `\\${character}`);

/**
 * A page of parties as lists show them (`PartySummary`), in alphabetical order of their Names (case aside), up to 100
 * at a time (`readPage`): all of them, those with one role, or those whose Name, an email or the tax number holds
 * every word searched (case aside). Throws `PageInputError` for a wrong `limit` or `cursor`.
 *
 * @example
 * const page = await listParties(database, { role: "client", search: "silva" });
 * const next = await listParties(database, { role: "client", search: "silva", cursor: page.nextCursor });
 */
export async function listParties(
  database: Kysely<PartyDatabase>,
  { role, search, cursor, limit }: PartyListInput = {},
): Promise<Page<PartySummary>> {
  let query = selectPartySummaries(database);
  if (role) {
    const table = ROLE_TABLES[role];
    query = query.where((expression) =>
      expression.exists(
        expression.selectFrom(table).select(`${table}.id`).whereRef(`${table}.party_id`, "=", "party.id"),
      ),
    );
  }
  for (const word of search?.trim().split(/\s+/).filter(Boolean) ?? []) {
    const pattern = `%${literal(word)}%`;
    query = query.where((expression) =>
      expression.or([
        expression("party.name", "ilike", pattern),
        expression.exists(
          expression
            .selectFrom("party_email as searched_email")
            .select("searched_email.id")
            .whereRef("searched_email.party_id", "=", "party.id")
            .where("searched_email.address", "ilike", pattern),
        ),
        expression.exists(
          expression
            .selectFrom("party_tax_number")
            .select("party_tax_number.id")
            .whereRef("party_tax_number.party_id", "=", "party.id")
            .where("party_tax_number.value", "ilike", pattern),
        ),
      ]),
    );
  }
  const page = await readPage(
    query,
    [
      { expression: sql`lower(party.name)`, direction: "asc", type: "text" },
      { expression: sql`party.id`, direction: "asc", type: "uuid" },
    ],
    { cursor, limit },
  );
  return { items: page.items.map(toPartySummary), nextCursor: page.nextCursor };
}
