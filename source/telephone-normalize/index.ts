import { PartyRefusal } from "@sharadox/party-web-library/party-refusal";
import type { TelephoneOptions } from "@sharadox/party-web-library/telephone-normalize/type";

/** E.164: a plus, a country code not starting with 0, at most 15 digits in all (at least 7 here). */
const E164 = /^\+[1-9]\d{6,14}$/;

/**
 * A telephone number in E.164 (`+351912345678`): spaces, dots, dashes and brackets go, a leading `00` becomes `+`, and
 * a number without its country gets `callingCode`. Throws `PartyRefusal("telephone-invalid")` for anything else.
 *
 * @example
 * normalizeTelephone("912 345 678", { callingCode: "351" }); // "+351912345678"
 */
export function normalizeTelephone(value: string, { callingCode }: TelephoneOptions = {}): string {
  let number = value.replace(/[\s.()-]/g, "");
  if (number.startsWith("00")) number = `+${number.slice(2)}`;
  if (!number.startsWith("+") && callingCode !== undefined) {
    if (!/^[1-9]\d{0,2}$/.test(callingCode)) throw new PartyRefusal("telephone-invalid");
    number = `+${callingCode}${number}`;
  }
  if (!E164.test(number)) throw new PartyRefusal("telephone-invalid");
  return number;
}
