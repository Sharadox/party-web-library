import { auditMigration } from "@sharadox/database-web-library/audit-migration";
import { typeCountMigration } from "@sharadox/database-web-library/type-count-migration";
import { createTypeTable } from "@sharadox/database-web-library/type-table-create";
import { createTypeCheck } from "@sharadox/database-web-library/type-check-create";
import { checkIdentifier } from "@sharadox/database-web-library/identifier";
import type { Migration } from "@sharadox/database-web-library/migration/type";
import type { PartyMigrationOptions } from "@sharadox/party-web-library/party-migration/type";

/** The table that records which party migrations a database has applied, in the parties' schema. */
export const PARTY_MIGRATION_TABLE = "party_migration";

/** Every table the party migrations make (besides the migration records). */
export const PARTY_TABLES = [
  "party",
  "party_person",
  "party_company",
  "party_client",
  "party_supplier",
  "party_referrer",
  "party_tax_number",
  "party_email",
  "party_email_main",
  "party_telephone",
  "address",
  "address_line_2",
  "party_address",
  "party_billing_address",
  "party_note",
  "party_language",
  "party_account",
  "party_contact_person",
] as const;

/** An id column, the same in every table. */
const ID = "id uuid primary key default uuidv7() check (uuid_extract_version(id) = 7)";

/** A text a person typed, trimmed, from 1 to `maximum` characters. */
const typed = (column: string, maximum: number) =>
  `${column} text not null check (${column} = btrim(${column}) and char_length(${column}) between 1 and ${maximum})`;

/** A country, ISO 3166-1 alpha-2 in capitals. */
const country = (column: string) => `${column} text not null check (${column} ~ '^[A-Z]{2}$')`;

/** The first migration: every table, check and function of the parties. */
function partyMigration(schema: string, accountTable: string, actorTable: string): string {
  return `
      create schema if not exists ${schema};
      ${auditMigration({ schema, actorTable })}
      ${typeCountMigration(schema)}

      -- A person or a company, with one Name (as in the account system), and exactly one of the two types.
      create table party (${ID}, ${typed("name", 200)});
      select audit_columns('party');
      ${createTypeTable("party_person", "party")}
      ${createTypeTable("party_company", "party")}
      ${createTypeCheck("party", ["party_person", "party_company"], "exactly-one")}

      -- What a party is to the company: any of these, or none yet.
      ${createTypeTable("party_client", "party")}
      ${createTypeTable("party_supplier", "party")}
      ${createTypeTable("party_referrer", "party")}

      -- The tax number (the NIF for invoices): one per party, and one party per number in a country.
      create table party_tax_number (
        ${ID},
        party_id uuid not null unique references party (id) on delete cascade,
        ${country("country_code")},
        value text not null check (value ~ '^[A-Z0-9]{2,20}$'),
        constraint party_tax_number_value_key unique (country_code, value)
      );
      select audit_columns('party_tax_number');

      -- Emails, in lowercase, once per party; a party with any has exactly one main email (checked at commit).
      create table party_email (
        ${ID},
        party_id uuid not null references party (id) on delete cascade,
        address text not null check (
          address = lower(btrim(address)) and char_length(address) <= 254 and address ~ '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$'
        ),
        constraint party_email_address_key unique (party_id, address),
        constraint party_email_party_key unique (id, party_id)
      );
      create index party_email_address on party_email (address);
      select audit_columns('party_email');
      create table party_email_main (
        ${ID},
        party_email_id uuid not null unique,
        party_id uuid not null unique,
        constraint party_email_main_email_fkey foreign key (party_email_id, party_id)
          references party_email (id, party_id) on delete cascade
      );
      select audit_columns('party_email_main');

      create function party_email_main_check() returns trigger
      language plpgsql set search_path = ${schema} as $$
      declare
        candidates uuid[] := array[]::uuid[];
        candidate uuid;
      begin
        if tg_op <> 'INSERT' then candidates := candidates || old.party_id; end if;
        if tg_op <> 'DELETE' then candidates := candidates || new.party_id; end if;
        foreach candidate in array candidates loop
          if exists (select 1 from party where id = candidate)
            and exists (select 1 from party_email where party_id = candidate)
              <> exists (select 1 from party_email_main where party_id = candidate) then
            raise exception 'a party with emails has exactly one main email' using errcode = '23514';
          end if;
        end loop;
        return null;
      end $$;
      create constraint trigger party_email_main_check after insert or update or delete on party_email
        deferrable initially deferred for each row execute function party_email_main_check();
      create constraint trigger party_email_main_check after insert or update or delete on party_email_main
        deferrable initially deferred for each row execute function party_email_main_check();

      -- Telephones, in E.164: business data for deliveries, never a sign-in or a Communication.
      create table party_telephone (
        ${ID},
        party_id uuid not null references party (id) on delete cascade,
        value text not null check (value ~ '^\\+[1-9][0-9]{6,14}$'),
        constraint party_telephone_value_key unique (party_id, value)
      );
      select audit_columns('party_telephone');

      -- Addresses, which other things (a job, a warehouse, an appointment) may point at too: a party's address that
      -- changes gets a new row, and rows nothing points at any more are swept (deleteUnusedAddresses).
      create table address (
        ${ID},
        ${typed("line_1", 200)},
        ${typed("postal_code", 20)},
        ${typed("locality", 100)},
        ${country("country_code")}
      );
      select audit_columns('address');
      create table address_line_2 (
        ${ID},
        address_id uuid not null unique references address (id) on delete cascade,
        ${typed("value", 200)}
      );
      select audit_columns('address_line_2');
      create table party_address (
        ${ID},
        party_id uuid not null references party (id) on delete cascade,
        address_id uuid not null unique references address (id) on delete cascade,
        constraint party_address_party_key unique (party_id, address_id)
      );
      select audit_columns('party_address');
      -- The address invoices carry: one of the party's own.
      create table party_billing_address (
        ${ID},
        party_id uuid not null unique,
        address_id uuid not null unique,
        constraint party_billing_address_party_address_fkey foreign key (party_id, address_id)
          references party_address (party_id, address_id) on delete cascade
      );
      select audit_columns('party_billing_address');

      -- Staff's notes.
      create table party_note (
        ${ID},
        party_id uuid not null references party (id) on delete cascade,
        ${typed("text", 10000)}
      );
      create index party_note_party on party_note (party_id);
      select audit_columns('party_note');

      -- The language of its emails until the party has an Account: a BCP 47 identifier in lowercase.
      create table party_language (
        ${ID},
        party_id uuid not null unique references party (id) on delete cascade,
        language_identifier text not null check (language_identifier ~ '^[a-z]{2,3}(-[a-z0-9]{2,8})*$')
      );
      select audit_columns('party_language');

      -- The link to an Account: one each way; deleting the Account deletes only the link.
      create table party_account (
        ${ID},
        party_id uuid not null unique references party (id) on delete cascade,
        account_id uuid not null unique references ${accountTable} (id) on delete cascade
      );
      select audit_columns('party_account');

      -- A company's people: a company party joined to a person party (checked at commit, so a type can switch).
      create table party_contact_person (
        ${ID},
        company_party_id uuid not null references party (id) on delete cascade,
        person_party_id uuid not null references party (id) on delete cascade,
        constraint party_contact_person_key unique (company_party_id, person_party_id),
        constraint party_contact_person_other check (company_party_id <> person_party_id)
      );
      create index party_contact_person_person on party_contact_person (person_party_id);
      select audit_columns('party_contact_person');

      create function party_contact_person_check() returns trigger
      language plpgsql set search_path = ${schema} as $$
      begin
        if tg_table_name = 'party_contact_person' then
          if exists (select 1 from party_contact_person where id = new.id)
            and (not exists (select 1 from party_company where party_id = new.company_party_id)
              or not exists (select 1 from party_person where party_id = new.person_party_id)) then
            raise exception 'a contact person joins a company to a person' using errcode = '23514';
          end if;
        elsif exists (select 1 from party_contact_person
          where (tg_table_name = 'party_company' and company_party_id = old.party_id
              and not exists (select 1 from party_company where party_id = old.party_id))
            or (tg_table_name = 'party_person' and person_party_id = old.party_id
              and not exists (select 1 from party_person where party_id = old.party_id))) then
          raise exception 'a contact person joins a company to a person' using errcode = '23514';
        end if;
        return null;
      end $$;
      create constraint trigger party_contact_person_check after insert or update on party_contact_person
        deferrable initially deferred for each row execute function party_contact_person_check();
      create constraint trigger party_contact_person_check after delete or update on party_company
        deferrable initially deferred for each row execute function party_contact_person_check();
      create constraint trigger party_contact_person_check after delete or update on party_person
        deferrable initially deferred for each row execute function party_contact_person_check();
`;
}

/**
 * party-web-library's migrations, forward only, for `migrate` (or `migrateParty`, which runs them in the right
 * schema): the parties' tables in `schema` (`platform` unless told), `party_account` referencing `accountTable`
 * (`account.account`) and the audit columns `actorTable` (`account.application_account`), with the actor setting
 * `<schema>.actor`. The same options must be given every time, or the migrations read as changed.
 *
 * @example
 * await migrate(database, createPartyMigrations(), { table: PARTY_MIGRATION_TABLE });
 */
export function createPartyMigrations({
  schema = "platform",
  accountTable = "account.account",
  actorTable = "account.application_account",
}: PartyMigrationOptions = {}): Migration[] {
  checkIdentifier(schema, "schema");
  checkIdentifier(accountTable, "table", { qualified: true });
  return [{ name: "0001-party", sql: partyMigration(schema, accountTable, actorTable) }];
}
