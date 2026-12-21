import { PartyRefusal } from "@sharadox/party-web-library/party-refusal";

/**
 * A language as parties keep it: a BCP 47 identifier in lowercase (`pt`, `en`, `pt-pt`). Throws
 * `PartyRefusal("language-invalid")` otherwise.
 *
 * @example
 * normalizeLanguage("pt-PT"); // "pt-pt"
 */
export function normalizeLanguage(value: string): string {
  const language = value.trim().toLowerCase();
  if (!/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/.test(language)) throw new PartyRefusal("language-invalid");
  return language;
}
