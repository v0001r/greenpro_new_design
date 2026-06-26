import { describe, expect, it } from "vitest";
import {
  TEAM_MEMBER_MOBILE_ALREADY_EXISTS,
  collectClientTeamMemberDuplicateErrors,
  isPhoneDuplicateMessage,
  mergeTeamMemberDuplicateFieldErrors,
  parseTeamMemberDuplicateFieldErrors,
  vendorPhoneToNationalDigits,
} from "./teamMemberCreate";

describe("vendorPhoneToNationalDigits", () => {
  it("normalizes +91 vendor phones to 10 digits", () => {
    expect(vendorPhoneToNationalDigits("+919876543210")).toBe("9876543210");
    expect(vendorPhoneToNationalDigits("919876543210")).toBe("9876543210");
  });
});

describe("parseTeamMemberDuplicateFieldErrors mobile", () => {
  it("maps phone duplicate API text to standard message", () => {
    expect(
      parseTeamMemberDuplicateFieldErrors({
        message: "Phone number already exists",
      }).mobile
    ).toBe(TEAM_MEMBER_MOBILE_ALREADY_EXISTS);
  });

  it("detects phone duplicate phrasing", () => {
    expect(isPhoneDuplicateMessage("Mobile Number already exists")).toBe(true);
  });

  it("maps email and phone duplicates from message array at once", () => {
    const errors = parseTeamMemberDuplicateFieldErrors({
      message: ["Email already exists", "Phone number already exists"],
    });
    expect(errors.email).toBe("Email already exists");
    expect(errors.mobile).toBe(TEAM_MEMBER_MOBILE_ALREADY_EXISTS);
  });
});

describe("collectClientTeamMemberDuplicateErrors", () => {
  const existingMembers = [
    { id: "1", email: "alice@example.com", mobile: "9876543210" },
    { id: "2", email: "bob@example.com", mobile: "9876543211" },
  ];

  it("returns both email and mobile duplicate errors together", () => {
    const errors = collectClientTeamMemberDuplicateErrors({
      email: "alice@example.com",
      mobile: "9876543211",
      existingMembers,
    });
    expect(errors.email).toBe("This email is already registered.");
    expect(errors.mobile).toBe(TEAM_MEMBER_MOBILE_ALREADY_EXISTS);
  });

  it("merges client and API duplicate errors", () => {
    const merged = mergeTeamMemberDuplicateFieldErrors(
      { email: "This email is already registered." },
      { mobile: TEAM_MEMBER_MOBILE_ALREADY_EXISTS }
    );
    expect(merged.email).toBe("This email is already registered.");
    expect(merged.mobile).toBe(TEAM_MEMBER_MOBILE_ALREADY_EXISTS);
  });
});
