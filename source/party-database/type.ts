import type { ColumnType, Generated } from "kysely";

/** The four audit columns every table has, kept by the audit trigger. */
export interface AuditColumns {
  created_at: ColumnType<Date, Date | string | undefined, never>;
  created_by: ColumnType<string | null, string | null | undefined, never>;
  last_updated_at: ColumnType<Date | null, never, never>;
  last_updated_by: ColumnType<string | null, never, never>;
}

/** A row's own id: a UUIDv7 the database makes unless given. */
export interface Row extends AuditColumns {
  id: Generated<string>;
}

/** A table holding nothing but the Party it marks (a type or a role). */
export interface PartyMark extends Row {
  party_id: string;
}

export interface PartyTable extends Row {
  name: string;
}

export interface PartyTaxNumberTable extends PartyMark {
  country_code: string;
  value: string;
}

export interface PartyEmailTable extends PartyMark {
  address: string;
}

export interface PartyEmailMainTable extends PartyMark {
  party_email_id: string;
}

export interface PartyTelephoneTable extends PartyMark {
  value: string;
}

export interface AddressTable extends Row {
  line_1: string;
  postal_code: string;
  locality: string;
  country_code: string;
}

export interface AddressLine2Table extends Row {
  address_id: string;
  value: string;
}

export interface PartyAddressTable extends PartyMark {
  address_id: string;
}

export interface PartyNoteTable extends PartyMark {
  text: string;
}

export interface PartyLanguageTable extends PartyMark {
  language_identifier: string;
}

export interface PartyAccountTable extends PartyMark {
  account_id: string;
}

export interface PartyContactPersonTable extends Row {
  company_party_id: string;
  person_party_id: string;
}

/** The tables of party-web-library, in the schema they were migrated into (the connection's search path). */
export interface PartyDatabase {
  party: PartyTable;
  party_person: PartyMark;
  party_company: PartyMark;
  party_tax_number: PartyTaxNumberTable;
  party_email: PartyEmailTable;
  party_email_main: PartyEmailMainTable;
  party_telephone: PartyTelephoneTable;
  address: AddressTable;
  address_line_2: AddressLine2Table;
  party_address: PartyAddressTable;
  party_billing_address: PartyAddressTable;
  party_note: PartyNoteTable;
  party_language: PartyLanguageTable;
  party_client: PartyMark;
  party_supplier: PartyMark;
  party_referrer: PartyMark;
  party_account: PartyAccountTable;
  party_contact_person: PartyContactPersonTable;
}
