import { expect, test } from "vitest";
import { normalizeTaxNumber } from "@sharadox/party-web-library/tax-number-normalize";

test("keeps a tax number in capitals, without spaces, dots, dashes or its country's prefix", () => {
  expect(normalizeTaxNumber({ countryCode: "pt", value: "PT 123 456 789" })).toEqual({
    countryCode: "PT",
    value: "123456789",
  });
  expect(normalizeTaxNumber({ countryCode: "ES", value: "b-1234567.8" })).toEqual({
    countryCode: "ES",
    value: "B12345678",
  });
});

test("checks a Portuguese NIF's check digit, a check of 10 or 11 being 0", () => {
  expect(normalizeTaxNumber({ countryCode: "PT", value: "501964843" }).value).toBe("501964843");
  expect(normalizeTaxNumber({ countryCode: "PT", value: "100000010" }).value).toBe("100000010");
  expect(() => normalizeTaxNumber({ countryCode: "PT", value: "501964842" })).toThrow("tax-number-invalid");
  expect(() => normalizeTaxNumber({ countryCode: "PT", value: "50196484" })).toThrow("tax-number-invalid");
});

test.each([
  { countryCode: "P", value: "123" },
  { countryCode: "ES", value: "1" },
  { countryCode: "ES", value: "1234/5" },
  { countryCode: "ES", value: "1".repeat(21) },
])("refuses %j", (taxNumber) => {
  expect(() => normalizeTaxNumber(taxNumber)).toThrow("tax-number-invalid");
});
