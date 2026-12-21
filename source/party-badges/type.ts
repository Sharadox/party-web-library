import type { PartyLocale } from "@sharadox/party-web-library/party-words/type";
import type { PartySummary } from "@sharadox/party-web-library/party/type";

export interface PartyBadgesProperties {
  locale: PartyLocale;
  party: Pick<PartySummary, "kind" | "roles" | "linked">;
}
