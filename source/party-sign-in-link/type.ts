/** The Account's verified emails, from the account system (account-web-library's `readVerifiedEmails`). */
export type VerifiedEmailRead = (accountId: string) => Promise<string[]>;

/**
 * What `linkPartyOnSignIn` found:
 *
 * - `already-linked`: the Account had its party;
 * - `linked`: exactly one unlinked party had one of its verified emails, and is now linked (tell the person: "Your Work
 *   Is Here");
 * - `ambiguous`: several unlinked parties had them, and none was linked (ask staff to choose, `partyIds`);
 * - `none`: no unlinked party had them.
 */
export type PartySignInLink =
  | { outcome: "already-linked"; partyId: string }
  | { outcome: "linked"; partyId: string }
  | { outcome: "ambiguous"; partyIds: string[] }
  | { outcome: "none" };
