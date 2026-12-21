import { sql, type Kysely } from "kysely";
import { afterAll, beforeAll, expect, test } from "vitest";
import {
  createPartyMigrations,
  PARTY_MIGRATION_TABLE,
  PARTY_TABLES,
} from "@sharadox/party-web-library/party-migration";
import { createTestPartyDatabase } from "@sharadox/party-web-library/test-party-database";
import type { TestPartyDatabase } from "@sharadox/party-web-library/test-party-database/type";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";

let memory: TestPartyDatabase;
beforeAll(async () => {
  memory = await createTestPartyDatabase();
});
afterAll(() => memory.close());

type Work = (transaction: Kysely<PartyDatabase>) => Promise<unknown>;
const inTransaction = (work: Work) => memory.database.transaction().execute(work);

/** A party of one kind, made in a transaction of its own. */
async function party(kind: "person" | "company" = "person", name = "Ana Silva"): Promise<string> {
  return inTransaction(async (transaction) => {
    const { id } = await transaction.insertInto("party").values({ name }).returning("id").executeTakeFirstOrThrow();
    await transaction
      .insertInto(kind === "person" ? "party_person" : "party_company")
      .values({ party_id: id })
      .execute();
    return id;
  }) as Promise<string>;
}

test("names the migration table and refuses tables that aren't plain names", () => {
  expect(PARTY_MIGRATION_TABLE).toBe("party_migration");
  expect(createPartyMigrations().map(({ name }) => name)).toEqual(["0001-party"]);
  expect(() => createPartyMigrations({ accountTable: "account.account; drop" })).toThrow("is not a plain table name");
  expect(createPartyMigrations({ schema: "shop" })[0]!.sql).toContain("set search_path = shop");
});

test("lists every table it makes", async () => {
  const { rows } = await sql<{ table_name: string }>`select table_name from information_schema.tables
    where table_schema = 'platform' and table_name <> ${PARTY_MIGRATION_TABLE}`.execute(memory.database);
  expect(rows.map(({ table_name }) => table_name).sort()).toEqual([...PARTY_TABLES].sort());
});

test("a party has exactly one type, checked at commit", async () => {
  await expect(
    inTransaction((transaction) => transaction.insertInto("party").values({ name: "No Type" }).execute()),
  ).rejects.toThrow("party has 0 type rows (exactly-one)");
  const id = await party("company");
  await expect(
    inTransaction((transaction) => transaction.insertInto("party_person").values({ party_id: id }).execute()),
  ).rejects.toThrow("party has 2 type rows (exactly-one)");
  // A type switches inside one transaction.
  await inTransaction(async (transaction) => {
    await transaction.deleteFrom("party_company").where("party_id", "=", id).execute();
    await transaction.insertInto("party_person").values({ party_id: id }).execute();
  });
});

test("a Name is trimmed and from 1 to 200 characters", async () => {
  await expect(party("person", " Ana")).rejects.toThrow("party_name_check");
  await expect(party("person", "")).rejects.toThrow("party_name_check");
  await expect(party("person", "a".repeat(201))).rejects.toThrow("party_name_check");
});

test("emails are lowercase, once per party, and a party with any has exactly one main one", async () => {
  const id = await party();
  await expect(
    inTransaction(async (transaction) => {
      await transaction.insertInto("party_email").values({ party_id: id, address: "Ana@Example.com" }).execute();
    }),
  ).rejects.toThrow("party_email_address_check");
  await expect(
    inTransaction(async (transaction) => {
      await transaction.insertInto("party_email").values({ party_id: id, address: "ana@example.com" }).execute();
    }),
  ).rejects.toThrow("a party with emails has exactly one main email");
  await inTransaction(async (transaction) => {
    const email = await transaction
      .insertInto("party_email")
      .values({ party_id: id, address: "ana@example.com" })
      .returning("id")
      .executeTakeFirstOrThrow();
    await transaction.insertInto("party_email_main").values({ party_id: id, party_email_id: email.id }).execute();
  });
  await expect(
    inTransaction((transaction) =>
      transaction.insertInto("party_email").values({ party_id: id, address: "ana@example.com" }).execute(),
    ),
  ).rejects.toThrow("party_email_address_key");
  // Another party's email can't be this party's main one.
  const other = await party();
  await expect(
    inTransaction(async (transaction) => {
      const email = await transaction
        .insertInto("party_email")
        .values({ party_id: other, address: "other@example.com" })
        .returning("id")
        .executeTakeFirstOrThrow();
      await transaction.insertInto("party_email_main").values({ party_id: id, party_email_id: email.id }).execute();
    }),
  ).rejects.toThrow();
  // The main email can't go alone, but goes with its party.
  await expect(
    inTransaction((transaction) => transaction.deleteFrom("party_email_main").where("party_id", "=", id).execute()),
  ).rejects.toThrow("a party with emails has exactly one main email");
  await memory.database.deleteFrom("party").where("id", "=", id).execute();
  expect(await memory.database.selectFrom("party_email").where("party_id", "=", id).selectAll().execute()).toEqual([]);
});

test("telephones are in E.164 and once per party", async () => {
  const id = await party();
  await expect(
    memory.database.insertInto("party_telephone").values({ party_id: id, value: "912 345 678" }).execute(),
  ).rejects.toThrow("party_telephone_value_check");
  await memory.database.insertInto("party_telephone").values({ party_id: id, value: "+351912345678" }).execute();
  await expect(
    memory.database.insertInto("party_telephone").values({ party_id: id, value: "+351912345678" }).execute(),
  ).rejects.toThrow("party_telephone_value_key");
});

test("a tax number belongs to one party in its country", async () => {
  const first = await party();
  const second = await party();
  await memory.database
    .insertInto("party_tax_number")
    .values({ party_id: first, country_code: "PT", value: "123456789" })
    .execute();
  await expect(
    memory.database
      .insertInto("party_tax_number")
      .values({ party_id: second, country_code: "PT", value: "123456789" })
      .execute(),
  ).rejects.toThrow("party_tax_number_value_key");
  await memory.database
    .insertInto("party_tax_number")
    .values({ party_id: second, country_code: "ES", value: "123456789" })
    .execute();
  await expect(
    memory.database
      .insertInto("party_tax_number")
      .values({ party_id: await party(), country_code: "pt", value: "1" })
      .execute(),
  ).rejects.toThrow("party_tax_number_country_code_check");
});

test("the billing address is one of the party's own addresses", async () => {
  const id = await party();
  const other = await party();
  const address = await memory.database
    .insertInto("address")
    .values({ line_1: "Rua Principal 1", postal_code: "8135-000", locality: "Almancil", country_code: "PT" })
    .returning("id")
    .executeTakeFirstOrThrow();
  await memory.database.insertInto("party_address").values({ party_id: id, address_id: address.id }).execute();
  await expect(
    memory.database.insertInto("party_billing_address").values({ party_id: other, address_id: address.id }).execute(),
  ).rejects.toThrow("party_billing_address_party_address_fkey");
  await memory.database.insertInto("party_billing_address").values({ party_id: id, address_id: address.id }).execute();
  // The address leaving the party takes the billing mark with it; the address itself stays for whatever uses it.
  await memory.database.deleteFrom("party_address").where("party_id", "=", id).execute();
  expect(await memory.database.selectFrom("party_billing_address").selectAll().execute()).toEqual([]);
  expect(await memory.database.selectFrom("address").where("id", "=", address.id).select("id").execute()).toHaveLength(
    1,
  );
});

test("an Account links to one party, and deleting the Account deletes only the link", async () => {
  const id = await party();
  const other = await party();
  const account = await memory.createAccount();
  await memory.database.insertInto("party_account").values({ party_id: id, account_id: account }).execute();
  await expect(
    memory.database.insertInto("party_account").values({ party_id: other, account_id: account }).execute(),
  ).rejects.toThrow("party_account_account_id_key");
  await memory.deleteAccount(account);
  expect(await memory.database.selectFrom("party_account").where("party_id", "=", id).selectAll().execute()).toEqual(
    [],
  );
  expect(await memory.database.selectFrom("party").where("id", "=", id).select("id").execute()).toHaveLength(1);
});

test("a contact person joins a company to a person, also when a type switches", async () => {
  const company = await party("company", "Hotel Sol");
  const person = await party();
  await expect(
    memory.database
      .insertInto("party_contact_person")
      .values({ company_party_id: person, person_party_id: company })
      .execute(),
  ).rejects.toThrow("a contact person joins a company to a person");
  await memory.database
    .insertInto("party_contact_person")
    .values({ company_party_id: company, person_party_id: person })
    .execute();
  await expect(
    inTransaction(async (transaction) => {
      await transaction.deleteFrom("party_company").where("party_id", "=", company).execute();
      await transaction.insertInto("party_person").values({ party_id: company }).execute();
    }),
  ).rejects.toThrow("a contact person joins a company to a person");
  await expect(
    inTransaction(async (transaction) => {
      await transaction.deleteFrom("party_person").where("party_id", "=", person).execute();
      await transaction.insertInto("party_company").values({ party_id: person }).execute();
    }),
  ).rejects.toThrow("a contact person joins a company to a person");
  // Deleting either party takes the link with it.
  await memory.database.deleteFrom("party").where("id", "=", person).execute();
  expect(
    await memory.database
      .selectFrom("party_contact_person")
      .where("company_party_id", "=", company)
      .selectAll()
      .execute(),
  ).toEqual([]);
});

test("every table records who made and last changed a row, from platform.actor", async () => {
  const actor = await memory.createActor();
  const id = (await inTransaction(async (transaction) => {
    await sql`select set_config('platform.actor', ${actor}, true)`.execute(transaction);
    const { id } = await transaction
      .insertInto("party")
      .values({ name: "Ana Silva" })
      .returning("id")
      .executeTakeFirstOrThrow();
    await transaction.insertInto("party_person").values({ party_id: id }).execute();
    return id;
  })) as string;
  const made = await memory.database.selectFrom("party").selectAll().where("id", "=", id).executeTakeFirstOrThrow();
  expect(made.created_by).toBe(actor);
  expect(made.last_updated_at).toBeNull();
  await inTransaction(async (transaction) => {
    await sql`select set_config('platform.actor', ${actor}, true)`.execute(transaction);
    await transaction.updateTable("party").set({ name: "Ana Maria Silva" }).where("id", "=", id).execute();
  });
  const changed = await memory.database.selectFrom("party").selectAll().where("id", "=", id).executeTakeFirstOrThrow();
  expect(changed.last_updated_by).toBe(actor);
  expect(changed.last_updated_at).toBeInstanceOf(Date);
});
