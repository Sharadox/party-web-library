/** What a Party is: one person, or one company. */
export type PartyKind = "person" | "company";

/** What a Party is to the company (any of them, or none yet). */
export type PartyRole = "client" | "supplier" | "referrer";

/** A tax number (the NIF in Portugal): its country (ISO 3166-1 alpha-2) and its value, without the country prefix. */
export interface TaxNumber {
  countryCode: string;
  value: string;
}

/** A postal address as typed: lines, postal code, locality and country (ISO 3166-1 alpha-2). */
export interface AddressInput {
  line1: string;
  line2?: string;
  postalCode: string;
  locality: string;
  countryCode: string;
}

/** One of a Party's addresses, given to `createParty` or `updateParty`; `billing` marks the one invoices carry. */
export interface PartyAddressInput extends AddressInput {
  billing?: boolean;
}

/** One of a Party's addresses as stored. */
export interface PartyAddress extends PartyAddressInput {
  id: string;
  billing: boolean;
}

/** A new Party. Lists are optional: the first email is the main one. */
export interface PartyInput {
  name: string;
  kind: PartyKind;
  roles?: PartyRole[];
  taxNumber?: TaxNumber;
  emails?: string[];
  telephones?: string[];
  addresses?: PartyAddressInput[];
  /** The language of its emails until it has an Account (a BCP 47 identifier in lowercase, `pt`, `en`). */
  language?: string;
  /** For a company: the people (person Parties) who speak for it. */
  contactPersonIds?: string[];
}

/** A change to a Party: what is given replaces what was there (a list as a whole, `null` removes a value). */
export interface PartyUpdate {
  partyId: string;
  name?: string;
  kind?: PartyKind;
  roles?: PartyRole[];
  taxNumber?: TaxNumber | null;
  emails?: string[];
  telephones?: string[];
  addresses?: PartyAddressInput[];
  language?: string | null;
  contactPersonIds?: string[];
}

/** A Party as lists show it. */
export interface PartySummary {
  id: string;
  name: string;
  kind: PartyKind;
  roles: PartyRole[];
  /** The main email, if it has any. */
  email: string | null;
  /** Whether an Account is linked to it. */
  linked: boolean;
}

/** A note staff wrote about a Party. */
export interface PartyNote {
  id: string;
  text: string;
  createdAt: Date;
  /** The Application Account that wrote it (null: a system job, or one that went). */
  createdBy: string | null;
}

/** A Party with everything it holds. */
export interface Party {
  id: string;
  name: string;
  kind: PartyKind;
  roles: PartyRole[];
  taxNumber: TaxNumber | null;
  /** The main one first. */
  emails: string[];
  telephones: string[];
  addresses: PartyAddress[];
  language: string | null;
  /** The Account linked to it. */
  accountId: string | null;
  /** For a company, its people; for a person, nothing. */
  contactPersons: PartySummary[];
  /** For a person, the companies it speaks for. */
  companies: PartySummary[];
  /** Newest first. */
  notes: PartyNote[];
  createdAt: Date;
}
