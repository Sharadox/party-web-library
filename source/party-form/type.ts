import type { ScreenAnswer } from "@sharadox/interface-web-library/screen-action/type";
import type { PartyFieldsProperties } from "@sharadox/party-web-library/party-fields/type";
import type { PartyInput } from "@sharadox/party-web-library/party/type";

export interface PartyFormProperties extends Omit<PartyFieldsProperties, "party"> {
  /** Creates the party (a server action around `createParty`): null once made, or why not. */
  onCreate: (input: PartyInput) => Promise<ScreenAnswer>;
  /** The card's title ("Add Party", "Add Client"); the words' Add Party by default. */
  title?: string;
}
