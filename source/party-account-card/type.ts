import type { ScreenAnswer } from "@sharadox/interface-web-library/screen-action/type";
import type { PartyLocale } from "@sharadox/party-web-library/party-words/type";
import type { Party } from "@sharadox/party-web-library/party/type";

export interface PartyAccountCardProperties {
  locale: PartyLocale;
  /** The party, on its way (`readParty`). */
  party: Promise<Party>;
  /** Takes the link away (a server action around `unlinkParty`); without it, no Unlink button. */
  onUnlink?: () => Promise<ScreenAnswer>;
  /** Draws the card without its own title, for a page whose section heading already says it. */
  hideTitle?: boolean;
}
