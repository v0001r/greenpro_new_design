import { describe, expect, it } from "vitest";
import {
  deriveQuickViewNextActivityFromUrnStatus,
  deriveRenewQuickViewNextActivityFromUrnStatus,
  isStalePreReviewNextActivity,
  isSupplementalUrnActivityLog,
  resolveQuickViewTimelineLog,
} from "./quickViewActivityTimeline";

describe("quickViewActivityTimeline", () => {
  it("detects supplemental site visit activity logs", () => {
    expect(isSupplementalUrnActivityLog("Admin added site visit location")).toBe(true);
    expect(isSupplementalUrnActivityLog("Site visit scheduled")).toBe(true);
    expect(isSupplementalUrnActivityLog("Vendor submitted process for review")).toBe(false);
  });

  it("flags stale submit-for-review next activity when urn status is past vendor submit", () => {
    expect(isStalePreReviewNextActivity("Submit for Review", 4)).toBe(true);
    expect(isStalePreReviewNextActivity("Submit for review", 6)).toBe(true);
    expect(isStalePreReviewNextActivity("Submit for Review", 3)).toBe(false);
    expect(isStalePreReviewNextActivity("Form verification", 6)).toBe(false);
  });

  it("skips supplemental logs and stale next_activity when resolving timeline row", () => {
    const logs = [
      {
        activity: "Vendor submitted process for review",
        next_activity: "Form verification",
        responsibility: "Vendor",
        next_responsibility: "Admin",
      },
      {
        activity: "Admin added site visit location",
        next_activity: "Submit for Review",
        responsibility: "Admin",
        next_responsibility: "Vendor",
      },
    ];

    const resolved = resolveQuickViewTimelineLog(logs, 6);
    expect(resolved?.activity).toBe("Vendor submitted process for review");
    expect(resolved?.next_activity).toBe("Form verification");
  });

  it("derives next activity from urn status when backend regresses", () => {
    expect(deriveQuickViewNextActivityFromUrnStatus(4)).toMatch(/admin review/i);
    expect(deriveQuickViewNextActivityFromUrnStatus(6)).toMatch(/final verification/i);
    expect(deriveQuickViewNextActivityFromUrnStatus(7)).toMatch(/certification fee payment/i);
  });

  it("derives renewal next activity labels for urn_status 12–17", () => {
    expect(deriveRenewQuickViewNextActivityFromUrnStatus(12)).toMatch(/renewal fee payment/i);
    expect(deriveRenewQuickViewNextActivityFromUrnStatus(15)).toMatch(/process review/i);
    expect(deriveRenewQuickViewNextActivityFromUrnStatus(17)).toMatch(/final verification/i);
  });
});
