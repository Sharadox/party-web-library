import { PartyRefusal } from "@sharadox/party-web-library/party-refusal";
import type { PartyAddressInput } from "@sharadox/party-web-library/party/type";

/** An address as stored: every part trimmed, the billing mark always there. */
export type NormalizedAddress = Omit<PartyAddressInput, "billing"> & { billing: boolean };

/** A part trimmed with runs of spaces joined, refused when empty or longer than `maximum`. */
function part(value: string, maximum: number): string {
  const text = value.trim().replace(/\s+/g, " ");
  if (text.length === 0 || text.length > maximum) throw new PartyRefusal("address-invalid");
  return text;
}

/**
 * An address as parties keep it: every part trimmed (runs of spaces joined), an empty second line left out, the
 * country in capitals (ISO 3166-1 alpha-2), a Portuguese postal code as `0000-000`. Throws
 * `PartyRefusal("address-invalid")` otherwise.
 *
 * @example
 * normalizeAddress({ line1: "Rua Principal 1", postalCode: "8135-000", locality: "Almancil", countryCode: "pt" });
 */
export function normalizeAddress({
  line1,
  line2,
  postalCode,
  locality,
  countryCode,
  billing,
}: PartyAddressInput): NormalizedAddress {
  const country = countryCode.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) throw new PartyRefusal("address-invalid");
  const postal = part(postalCode, 20);
  if (country === "PT" && !/^\d{4}-\d{3}$/.test(postal)) throw new PartyRefusal("address-invalid");
  const second = line2?.trim() ? part(line2, 200) : undefined;
  return {
    line1: part(line1, 200),
    ...(second === undefined ? {} : { line2: second }),
    postalCode: postal,
    locality: part(locality, 100),
    countryCode: country,
    billing: billing === true,
  };
}
