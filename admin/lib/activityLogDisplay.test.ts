import { describe, expect, it } from "vitest";
import { formatQuickViewActivityName, formatQuickViewNextActivity } from "./activityLogDisplay";

describe("activityLogDisplay", () => {
  it("maps vendor proposal rejection activity to proposal document wording", () => {
    expect(
      formatQuickViewActivityName("Vendor rejected registration fee proposal: this not correct", {
        vendorRejectedProposal: true,
      })
    ).toBe("Vendor rejected proposal document: this not correct");
  });

  it("maps next activity when vendor rejected proposal", () => {
    expect(
      formatQuickViewNextActivity("Approve Registration Fee", { vendorRejectedProposal: true })
    ).toBe("Upload revised proposal document");
  });

  it("infers proposal rejection from current activity when payment flag missing", () => {
    expect(
      formatQuickViewNextActivity("Approve Registration Fee", {
        currentActivity: "Vendor rejected registration fee proposal: typo",
      })
    ).toBe("Upload revised proposal document");
  });

  it("leaves unrelated activity text unchanged", () => {
    expect(formatQuickViewActivityName("Registration payment approved by admin")).toBe(
      "Registration payment approved by admin"
    );
  });

  it("replaces stale submit-for-review next activity using urn status", () => {
    expect(
      formatQuickViewNextActivity("Submit for Review", {
        urnStatus: 6,
        currentActivity: "Admin added site visit location",
      })
    ).toMatch(/final verification/i);
  });
});
