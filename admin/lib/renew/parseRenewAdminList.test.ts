import { describe, expect, it } from "vitest";
import { renewAdminListUrnStatusLabel } from "./parseRenewAdminList";
import { RENEW_URN_STATUS } from "./urnStatus";

describe("renewAdminListUrnStatusLabel", () => {
  it("maps urn_status codes to renewal workflow labels", () => {
    expect(renewAdminListUrnStatusLabel(RENEW_URN_STATUS.PAYMENT_PENDING)).toBe("Renewal Payment Pending");
    expect(renewAdminListUrnStatusLabel(RENEW_URN_STATUS.PAYMENT_SUBMITTED)).toBe("Renewal Payment Submitted");
    expect(renewAdminListUrnStatusLabel(RENEW_URN_STATUS.PAYMENT_APPROVED)).toBe("Renewal Payment Approved");
    expect(renewAdminListUrnStatusLabel(RENEW_URN_STATUS.CHECK_PROCESS_FORMS)).toBe("Check Process Forms");
    expect(renewAdminListUrnStatusLabel(RENEW_URN_STATUS.VENDOR_RESPONSE_PENDING)).toBe("Vendor Response Pending");
    expect(renewAdminListUrnStatusLabel(RENEW_URN_STATUS.FINAL_VERIFICATION_PENDING)).toBe(
      "Final Verification Pending"
    );
    expect(renewAdminListUrnStatusLabel(RENEW_URN_STATUS.VERIFICATION_COMPLETED)).toBe("Verification Completed");
  });

  it("maps API string labels to renewal workflow labels", () => {
    expect(renewAdminListUrnStatusLabel("Renewal Payment Submitted")).toBe("Renewal Payment Submitted");
    expect(renewAdminListUrnStatusLabel("Renewal Payment Approved")).toBe("Renewal Payment Approved");
    expect(renewAdminListUrnStatusLabel("Check Process Forms")).toBe("Check Process Forms");
  });
});
