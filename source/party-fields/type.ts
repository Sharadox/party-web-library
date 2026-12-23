import type { ScreenRefusal } from "@sharadox/interface-web-library/screen-action/type";
import type { PartyLocale } from "@sharadox/party-web-library/party-words/type";
import type { Party, PartyKind, PartyRole } from "@sharadox/party-web-library/party/type";

export interface PartyFieldsProperties {
  locale: PartyLocale;
  /** The party being edited (its values fill the fields); none for a new one. */
  party?: Party;
  /** The roles a new party starts with (a client, in the Clients area). */
  defaultRoles?: PartyRole[];
  /**
   * The kind a new party starts as (`person` by default; a supplier is mostly a `company`); null for none, so it must be
   * chosen.
   */
  defaultKind?: PartyKind | null;
  /** Why the Kind can't be taken (none chosen), shown under it. */
  kindError?: string;
  /** The server's refusal of the last save, shown on the field it is about (`partyRefusalField`); none by default. */
  refusal?: ScreenRefusal | null;
  /** Called when a Kind is chosen. */
  onKindChange?: (kind: PartyKind) => void;
  /** The country a new address and tax number start in (ISO 3166-1 alpha-2, `PT`). */
  defaultCountryCode?: string;
  /** The languages its emails may be in (BCP 47 identifiers with words in `PARTY_WORDS.language`: `en`, `pt`). */
  languages?: readonly ("en" | "pt")[];
}

/** A field a refusal can be about: its form name. */
export type PartyField = "name" | "emails" | "telephones" | "tax-number" | "line-1";
