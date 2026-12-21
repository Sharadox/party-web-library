import { expect, test } from "vitest";
import { normalizeTelephone } from "@sharadox/party-web-library/telephone-normalize";

test("writes a number in E.164, from + or 00, without spaces, dots, dashes or brackets", () => {
  expect(normalizeTelephone("+351 912 345 678")).toBe("+351912345678");
  expect(normalizeTelephone("00351-912.345.678")).toBe("+351912345678");
  expect(normalizeTelephone("+44 (20) 7946 0958")).toBe("+442079460958");
});

test("gives a number without its country the configured calling code", () => {
  expect(normalizeTelephone("912 345 678", { callingCode: "351" })).toBe("+351912345678");
  expect(normalizeTelephone("+34 600 000 000", { callingCode: "351" })).toBe("+34600000000");
});

test.each([["912 345 678"], ["+0 912"], ["+351 91a"], ["+1234567890123456"], ["123"]])("refuses %j", (value) => {
  expect(() => normalizeTelephone(value)).toThrow("telephone-invalid");
});

test("refuses a calling code that isn't one", () => {
  expect(() => normalizeTelephone("912345678", { callingCode: "+351" })).toThrow("telephone-invalid");
});
