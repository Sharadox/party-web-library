import type { Kysely } from "kysely";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";
import type { PartySummaryRow } from "@sharadox/party-web-library/party-summary-select/type";
import type { PartySummary } from "@sharadox/party-web-library/party/type";

/**
 * A query of parties as lists show them (`PartySummaryRow`: the Name, the main email, the kind, the roles and whether
 * an Account is linked), to filter and order further.
 *
 * @example
 * const rows = await selectPartySummaries(database).where("party.id", "in", ids).execute();
 */
export function selectPartySummaries(database: Kysely<PartyDatabase>) {
  return database
    .selectFrom("party")
    .leftJoin("party_email_main", "party_email_main.party_id", "party.id")
    .leftJoin("party_email", "party_email.id", "party_email_main.party_email_id")
    .select((expression) => {
      const has = (table: "party_company" | "party_client" | "party_supplier" | "party_referrer" | "party_account") =>
        expression
          .exists(expression.selectFrom(table).select(`${table}.id`).whereRef(`${table}.party_id`, "=", "party.id"))
          .$castTo<boolean>();
      return [
        "party.id",
        "party.name",
        "party_email.address as email",
        has("party_company").as("company"),
        has("party_client").as("client"),
        has("party_supplier").as("supplier"),
        has("party_referrer").as("referrer"),
        has("party_account").as("linked"),
      ];
    });
}

/**
 * A summary row as a `PartySummary`.
 *
 * @example
 * const summaries = rows.map(toPartySummary);
 */
export function toPartySummary({
  id,
  name,
  email,
  company,
  client,
  supplier,
  referrer,
  linked,
}: PartySummaryRow): PartySummary {
  return {
    id,
    name,
    kind: company ? "company" : "person",
    roles: [
      ...(client ? ["client" as const] : []),
      ...(supplier ? ["supplier" as const] : []),
      ...(referrer ? ["referrer" as const] : []),
    ],
    email,
    linked,
  };
}
