import type { ReactNode } from "react";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { PageRead } from "@sharadox/interface-web-library/paged-list/type";
import type { PartyLocale } from "@sharadox/party-web-library/party-words/type";
import type { PartySummary } from "@sharadox/party-web-library/party/type";

export interface PartyTableProperties {
  locale: PartyLocale;
  /** The first page, on its way (`listParties`). */
  parties: Promise<Page<PartySummary>>;
  /** Reads the next page (a server action around `listParties` with the same filters), as the list's end nears. */
  readPartyPage: PageRead<PartySummary>;
  /** A party's page. */
  partyHref: (party: PartySummary) => string;
  /** What the table holds ("Clients"); the words' Parties by default. */
  caption?: string;
  /** The way to add the first one, shown when there is none (an Add button). */
  addAction?: ReactNode;
}
