import { expect, test } from "vitest";
import { normalizeAddress } from "@sharadox/party-web-library/address-normalize";

test("trims every part, joins runs of spaces, and drops an empty second line", () => {
  expect(
    normalizeAddress({
      line1: "  Rua  Principal 1 ",
      line2: "  ",
      postalCode: " 8135-000",
      locality: "Almancil ",
      countryCode: "pt",
      billing: true,
    }),
  ).toEqual({
    line1: "Rua Principal 1",
    postalCode: "8135-000",
    locality: "Almancil",
    countryCode: "PT",
    billing: true,
  });
  expect(
    normalizeAddress({ line1: "Calle 2", line2: "Piso 3", postalCode: "28001", locality: "Madrid", countryCode: "ES" }),
  ).toEqual({
    line1: "Calle 2",
    line2: "Piso 3",
    postalCode: "28001",
    locality: "Madrid",
    countryCode: "ES",
    billing: false,
  });
});

test.each([
  { line1: "", postalCode: "8135-000", locality: "Almancil", countryCode: "PT" },
  { line1: "Rua 1", postalCode: "8135", locality: "Almancil", countryCode: "PT" },
  { line1: "Rua 1", postalCode: "28001", locality: "", countryCode: "ES" },
  { line1: "Rua 1", postalCode: "28001", locality: "Madrid", countryCode: "Spain" },
  { line1: "a".repeat(201), postalCode: "28001", locality: "Madrid", countryCode: "ES" },
  { line1: "Rua 1", line2: "a".repeat(201), postalCode: "28001", locality: "Madrid", countryCode: "ES" },
  { line1: "Rua 1", postalCode: "1".repeat(21), locality: "Madrid", countryCode: "ES" },
  { line1: "Rua 1", postalCode: "28001", locality: "a".repeat(101), countryCode: "ES" },
])("refuses %j", (address) => {
  expect(() => normalizeAddress(address)).toThrow("address-invalid");
});
