import { PartyRefusal } from "@sharadox/party-web-library/party-refusal";
import type { TaxNumber } from "@sharadox/party-web-library/party/type";

/** Whether nine digits are a Portuguese NIF: weights 9 to 2, then 11 minus the remainder (10 and 11 count as 0). */
function isPortugueseTaxNumber(value: string): boolean {
  if (!/^\d{9}$/.test(value)) return false;
  const digits = [...value].map(Number);
  const sum = digits.slice(0, 8).reduce((total, digit, index) => total + digit * (9 - index), 0);
  const check = 11 - (sum % 11);
  return (check >= 10 ? 0 : check) === digits[8];
}

/**
 * A tax number as parties keep it: the country in capitals, the value in capitals without spaces, dots, dashes or the
 * country's own prefix (`PT123456789` → `123456789`), 2 to 20 letters and digits; a Portuguese NIF's check digit is
 * checked. Throws `PartyRefusal("tax-number-invalid")` otherwise.
 *
 * @example
 * normalizeTaxNumber({ countryCode: "pt", value: "PT 501 964 843" }); // { countryCode: "PT", value: "501964843" }
 */
export function normalizeTaxNumber({ countryCode, value }: TaxNumber): TaxNumber {
  const country = countryCode.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) throw new PartyRefusal("tax-number-invalid");
  let number = value.toUpperCase().replace(/[\s.-]/g, "");
  if (number.startsWith(country)) number = number.slice(2);
  if (!/^[A-Z0-9]{2,20}$/.test(number)) throw new PartyRefusal("tax-number-invalid");
  if (country === "PT" && !isPortugueseTaxNumber(number)) throw new PartyRefusal("tax-number-invalid");
  return { countryCode: country, value: number };
}
