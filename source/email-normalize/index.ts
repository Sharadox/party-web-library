import { PartyRefusal } from "@sharadox/party-web-library/party-refusal";

/** An address with one @, no spaces, and a dot in its domain. */
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/**
 * An email as parties keep it: trimmed and in lowercase (so the account system's verified emails match it), at most
 * 254 characters. Throws `PartyRefusal("email-invalid")` for anything that isn't an email.
 *
 * @example
 * normalizeEmail(" Ana@Example.com "); // "ana@example.com"
 */
export function normalizeEmail(value: string): string {
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) throw new PartyRefusal("email-invalid");
  return email;
}
