import type { ReactNode } from "react";
import type { PartyLocale } from "@sharadox/party-web-library/party-words/type";
import type { PartySummary } from "@sharadox/party-web-library/party/type";

export interface PartyCardProperties {
  locale: PartyLocale;
  /** The party (undefined while on its way: skeletons the size of its values). */
  party: PartySummary | undefined;
  /** Where its Name leads (the party's page). */
  href?: string;
  /** A button beside it, centered on the card's height (Change Client). */
  action?: ReactNode;
}
