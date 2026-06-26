import axios, { type AxiosError } from "axios";
import { describe, expect, it } from "vitest";
import {
  parseStandardDuplicateNameApiError,
  STANDARD_NAME_DUPLICATE_FIELD_MESSAGE,
} from "./standardSaveErrors";

function ax(data: unknown, status: number): AxiosError {
  return {
    isAxiosError: true,
    response: { status, data },
  } as AxiosError;
}

describe("parseStandardDuplicateNameApiError", () => {
  it("returns default message for 409 with empty body", () => {
    expect(parseStandardDuplicateNameApiError(ax({}, 409))).toBe(
      STANDARD_NAME_DUPLICATE_FIELD_MESSAGE
    );
  });

  it("returns API message when duplicate standard wording", () => {
    const msg = "Standard name already exists";
    expect(parseStandardDuplicateNameApiError(ax({ message: msg }, 400))).toBe(msg);
  });

  it("returns null for unrelated 400", () => {
    expect(
      parseStandardDuplicateNameApiError(ax({ message: "Invalid PDF format" }, 400))
    ).toBeNull();
  });

  it("detects Laravel-style name taken", () => {
    const msg = "The name has already been taken.";
    expect(parseStandardDuplicateNameApiError(ax({ message: msg }, 422))).toBe(msg);
  });

  it("returns null for non-axios errors", () => {
    expect(parseStandardDuplicateNameApiError(new Error("fail"))).toBeNull();
  });

  it("returns null when payload is not an axios error", () => {
    expect(parseStandardDuplicateNameApiError({ isAxiosError: false })).toBeNull();
  });
});
