import type { PartyUpdate } from "@sharadox/party-web-library/party/type";
import type { TelephoneOptions } from "@sharadox/party-web-library/telephone-normalize/type";

/** The details `writePartyDetails` writes: whatever is given, replacing what was there. */
export type PartyDetails = Omit<PartyUpdate, "partyId" | "name">;

/** How party functions read what people type. */
export type PartyOptions = TelephoneOptions;
