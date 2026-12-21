import type { PartyLocale } from "@sharadox/party-web-library/party-words/type";
import type { Party, PartyRole } from "@sharadox/party-web-library/party/type";

export interface PartyFieldsProperties {
  locale: PartyLocale;
  /** The party being edited (its values fill the fields); none for a new one. */
  party?: Party;
  /** The roles a new party starts with (a client, in the Clients area). */
  defaultRoles?: PartyRole[];
  /** The country a new address and tax number start in (ISO 3166-1 alpha-2, `PT`). */
  defaultCountryCode?: string;
  /** The languages its emails may be in (BCP 47 identifiers with words in `PARTY_WORDS.language`: `en`, `pt`). */
  languages?: readonly ("en" | "pt")[];
}
