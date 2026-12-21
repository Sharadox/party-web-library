import type { PartyRefusalReason } from "@sharadox/party-web-library/party-refusal/type";

/**
 * What a party function throws when it refuses: an expected answer for the caller (an API's 400 or 409, a screen's
 * notification), never a crash.
 *
 * @example
 * throw new PartyRefusal("tax-number-taken");
 */
export class PartyRefusal extends Error {
  readonly reason: PartyRefusalReason;
  constructor(reason: PartyRefusalReason) {
    super(reason);
    this.name = "PartyRefusal";
    this.reason = reason;
  }
}

/**
 * Whether something thrown is a `PartyRefusal`.
 *
 * @example
 * if (isPartyRefusal(error)) return { refused: error.reason };
 */
export function isPartyRefusal(error: unknown): error is PartyRefusal {
  return error instanceof PartyRefusal;
}
