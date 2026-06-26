import { describe, expect, it } from "vitest";
import {
  getNonWhitespaceCount,
  getPassportFieldError,
  isPassportValid,
  PASSPORT_NON_WHITESPACE_MAX,
} from "./passportValidation";

describe("isPassportValid", () => {
  it("allows empty passport content", () => {
    expect(isPassportValid("")).toEqual({ ok: true });
    expect(isPassportValid("<p><br></p>")).toEqual({ ok: true });
  });

  it("rejects content above the non-whitespace limit", () => {
    const tooLong = "a".repeat(PASSPORT_NON_WHITESPACE_MAX + 1);
    expect(isPassportValid(tooLong).ok).toBe(false);
  });

  it("accepts valid passport content", () => {
    expect(isPassportValid("<p>Valid passport summary</p>")).toEqual({ ok: true });
  });
});

describe("getPassportFieldError", () => {
  it("returns undefined for empty content", () => {
    expect(getPassportFieldError("")).toBeUndefined();
    expect(getPassportFieldError("<p><br></p>")).toBeUndefined();
  });

  it("returns undefined for valid content", () => {
    expect(getPassportFieldError("<p>Summary</p>")).toBeUndefined();
  });
});

describe("getNonWhitespaceCount", () => {
  it("ignores HTML tags and whitespace", () => {
    expect(getNonWhitespaceCount("<p>Hello world</p>")).toBe(10);
  });
});
