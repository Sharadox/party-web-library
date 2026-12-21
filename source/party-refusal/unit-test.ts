import { expect, test } from "vitest";
import { isPartyRefusal, PartyRefusal } from "@sharadox/party-web-library/party-refusal";

test("carries its reason and is told apart from other errors", () => {
  const refusal = new PartyRefusal("tax-number-taken");
  expect(refusal.reason).toBe("tax-number-taken");
  expect(refusal.message).toBe("tax-number-taken");
  expect(refusal.name).toBe("PartyRefusal");
  expect(isPartyRefusal(refusal)).toBe(true);
  expect(isPartyRefusal(new Error("tax-number-taken"))).toBe(false);
});
