import { expect, test } from "vitest";
import { normalizePartyName } from "@sharadox/party-web-library/party-name-normalize";

test("trims a Name and joins runs of spaces", () => {
  expect(normalizePartyName("  Ana   Silva ")).toBe("Ana Silva");
});

test.each(["", "   ", "a".repeat(201)])("refuses %j", (value) => {
  expect(() => normalizePartyName(value)).toThrow("name-invalid");
});
