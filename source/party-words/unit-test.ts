import { expect, test } from "vitest";
import { explainPartyRefusal, PARTY_WORDS, say } from "@sharadox/party-web-library/party-words";

test("says a text in each language", () => {
  expect(say(PARTY_WORDS.field.taxNumber, "en")).toBe("Tax Number");
  expect(say(PARTY_WORDS.field.taxNumber, "pt")).toBe("NIF");
});

test("explains every refusal, and a generic sentence for one it doesn't know", () => {
  expect(explainPartyRefusal({ reason: "tax-number-taken" }, "pt")).toBe("Outra entidade tem esse NIF.");
  expect(explainPartyRefusal({ reason: "rate-limit" }, "en")).toBe("That didn't work. Please try again.");
});

test("every text has both languages, none empty", () => {
  const texts = Object.values(PARTY_WORDS).flatMap((group) => Object.values(group));
  for (const text of texts) {
    expect(text.en.length).toBeGreaterThan(0);
    expect(text.pt.length).toBeGreaterThan(0);
  }
});
