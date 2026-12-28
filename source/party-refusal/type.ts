/**
 * Why a party function refused (a reason key; words for it come from `PARTY_WORDS` or the application):
 *
 * - `party-missing`, `note-missing`: no such party, or no such note of that party;
 * - `name-invalid`, `email-invalid`, `telephone-invalid`, `tax-number-invalid`, `address-invalid`, `language-invalid`,
 *   `note-invalid`: a value that isn't one;
 * - `billing-address-invalid`: more than one billing address;
 * - `contact-person-invalid`: a contact person that isn't a person, or given to a party that isn't a company (or a
 *   type switch that would leave one so);
 * - `tax-number-taken`: another party has that tax number;
 * - `party-in-use`: something else (a job, an order) still needs the party;
 * - `party-linked`: the party is linked to another Account; `account-taken`: the Account is linked to another party;
 * - `merge-same`: a party merged into itself; `merge-conflict`: two parties that can't become one (two Accounts, two
 *   tax numbers, kinds that disagree with their contact persons, or something else holding both once).
 */
export type PartyRefusalReason =
  | "party-missing"
  | "note-missing"
  | "name-invalid"
  | "email-invalid"
  | "telephone-invalid"
  | "tax-number-invalid"
  | "address-invalid"
  | "language-invalid"
  | "note-invalid"
  | "billing-address-invalid"
  | "contact-person-invalid"
  | "tax-number-taken"
  | "party-in-use"
  | "party-linked"
  | "account-taken"
  | "merge-same"
  | "merge-conflict";
