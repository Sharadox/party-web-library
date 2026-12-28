import type { ScreenAnswer } from "@sharadox/interface-web-library/screen-action/type";
import type { PartyLocale } from "@sharadox/party-web-library/party-words/type";
import type { PartyNote } from "@sharadox/party-web-library/party/type";

export interface PartyNoteListProperties {
  locale: PartyLocale;
  /** The party's notes, newest first, on their way (`readParty`'s `notes`). */
  notes: Promise<PartyNote[]>;
  /** Adds a note (a server action around `addPartyNote`): null once added, or why not. */
  onAdd: (text: string) => Promise<ScreenAnswer>;
  /** Deletes a note (a server action around `deletePartyNote`). */
  onDelete: (noteId: string) => Promise<ScreenAnswer>;
  /** The time zone dates are shown in (the company's, `Europe/Lisbon`); the reader's by default. */
  timeZone?: string;
  /** Draws the card without its own title, for a page whose section heading already says it. */
  hideTitle?: boolean;
}
