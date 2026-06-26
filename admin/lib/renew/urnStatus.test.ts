import { describe, expect, it } from "vitest";
import {
  RENEW_URN_STATUS,
  canAdminAccessRenewProcessTabs,
  getRenewUrnStatusLabel,
} from "@/lib/renew/urnStatus";

describe("canAdminAccessRenewProcessTabs", () => {
  it("keeps process tabs locked until vendor submits for review (status 15)", () => {
    expect(canAdminAccessRenewProcessTabs(RENEW_URN_STATUS.PAYMENT_PENDING)).toBe(false);
    expect(canAdminAccessRenewProcessTabs(RENEW_URN_STATUS.PAYMENT_SUBMITTED)).toBe(false);
    expect(canAdminAccessRenewProcessTabs(RENEW_URN_STATUS.PAYMENT_APPROVED)).toBe(false);
  });

  it("unlocks process tabs after vendor final submit (status 15+)", () => {
    expect(canAdminAccessRenewProcessTabs(RENEW_URN_STATUS.CHECK_PROCESS_FORMS)).toBe(true);
    expect(canAdminAccessRenewProcessTabs(RENEW_URN_STATUS.VENDOR_RESPONSE_PENDING)).toBe(true);
    expect(canAdminAccessRenewProcessTabs(RENEW_URN_STATUS.FINAL_VERIFICATION_PENDING)).toBe(true);
    expect(canAdminAccessRenewProcessTabs(RENEW_URN_STATUS.VERIFICATION_COMPLETED)).toBe(true);
  });
});

describe("getRenewUrnStatusLabel", () => {
  it("returns distinct labels per workflow stage", () => {
    expect(getRenewUrnStatusLabel(RENEW_URN_STATUS.CHECK_PROCESS_FORMS)).toBe("Check Process Forms");
    expect(getRenewUrnStatusLabel("final verification pending")).toBe("Final Verification Pending");
  });
});
