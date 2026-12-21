import type {
  PartyAddressInput,
  PartyKind,
  PartyRole,
  PartyUpdate,
  TaxNumber,
} from "@sharadox/party-web-library/party/type";

/** A change read from a party's form: every value is there, as the form holds it. */
export interface PartyFormUpdate extends PartyUpdate {
  name: string;
  kind: PartyKind;
  roles: PartyRole[];
  taxNumber: TaxNumber | null;
  emails: string[];
  telephones: string[];
  addresses: PartyAddressInput[];
  language: string | null;
}
