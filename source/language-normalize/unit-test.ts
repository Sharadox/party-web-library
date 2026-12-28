import { expect, test } from "vitest";
import { normalizeLanguage } from "@sharadox/party-web-library/language-normalize";

test("keeps a BCP 47 identifier in lowercase", () => {
  expect(normalizeLanguage(" PT ")).toBe("pt");
  expect(normalizeLanguage("pt-PT")).toBe("pt-pt");
});

test.each(["", "p", "portuguese", "pt_PT", "pt-"])("refuses %j", (value) => {
  expect(() => normalizeLanguage(value)).toThrow("language-invalid");
});
