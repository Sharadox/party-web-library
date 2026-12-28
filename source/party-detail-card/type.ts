import type { ScreenAnswer } from "@sharadox/interface-web-library/screen-action/type";
import type { PartyFieldsProperties } from "@sharadox/party-web-library/party-fields/type";
import type { Party, PartyUpdate } from "@sharadox/party-web-library/party/type";

export interface PartyDetailCardProperties extends Omit<PartyFieldsProperties, "party" | "defaultRoles"> {
  /** The party, on its way (`readParty`). */
  party: Promise<Party>;
  /** Saves a change (a server action around `updateParty`): null once saved, or why not. */
  onSave: (update: PartyUpdate) => Promise<ScreenAnswer>;
}
