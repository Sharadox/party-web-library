import { expect, test } from "vitest";
import { normalizeEmail } from "@sharadox/party-web-library/email-normalize";

test("keeps an email trimmed and in lowercase", () => {
  expect(normalizeEmail("  Ana.Silva@Example.COM ")).toBe("ana.silva@example.com");
});

test.each(["", "ana", "ana@example", "ana @example.com", "a@b@example.com", `${"a".repeat(250)}@example.com`])(
  "refuses %j",
  (value) => {
    expect(() => normalizeEmail(value)).toThrow("email-invalid");
  },
);
