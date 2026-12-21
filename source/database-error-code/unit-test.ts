import { expect, test } from "vitest";
import { databaseErrorCode } from "@sharadox/party-web-library/database-error-code";

test("reads a database error's code, and nothing from anything else", () => {
  expect(databaseErrorCode(Object.assign(new Error("duplicate"), { code: "23505" }))).toBe("23505");
  expect(databaseErrorCode(Object.assign(new Error("system"), { code: 5 }))).toBeUndefined();
  expect(databaseErrorCode(new Error("plain"))).toBeUndefined();
  expect(databaseErrorCode(null)).toBeUndefined();
  expect(databaseErrorCode("text")).toBeUndefined();
});
