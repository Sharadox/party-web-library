import type { PartyLocale } from "@sharadox/party-web-library/party-words/type";
import type { PartyAddressInput, PartyKind, PartyRole, TaxNumber } from "@sharadox/party-web-library/party/type";

/** What the details show: a party's values, stored or as just typed. */
export interface PartyDetailValues {
  kind: PartyKind;
  roles: PartyRole[];
  taxNumber: TaxNumber | null;
  emails: string[];
  telephones: string[];
  addresses: PartyAddressInput[];
  language: string | null;
}

export interface PartyDetailViewProperties {
  locale: PartyLocale;
  values: PartyDetailValues;
}
