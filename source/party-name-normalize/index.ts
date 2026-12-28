import { PARTY_NAME_MAXIMUM_LENGTH } from "@sharadox/party-web-library/party";
import { PartyRefusal } from "@sharadox/party-web-library/party-refusal";

/**
 * A party's Name as kept: trimmed, runs of spaces joined, 1 to 200 characters. Throws
 * `PartyRefusal("name-invalid")` otherwise.
 *
 * @example
 * normalizePartyName(" Ana  Silva "); // "Ana Silva"
 */
export function normalizePartyName(value: string): string {
  const name = value.trim().replace(/\s+/g, " ");
  if (name.length === 0 || name.length > PARTY_NAME_MAXIMUM_LENGTH) throw new PartyRefusal("name-invalid");
  return name;
}
