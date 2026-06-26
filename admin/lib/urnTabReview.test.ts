import { describe, expect, it } from "vitest";
import {
  ADMIN_PROCESS_TAB_KEYS,
  aggregateRawMaterialsTabStatus,
  buildReviewStatusMap,
  deriveQuickViewActions,
  canShowRenewAdminTabReviewActions,
  canShowUncertifiedAdminTabReviewActions,
  formatUrnTabReviewToastMessage,
  getTabRejectionRemarks,
  getTabReviewStatus,
  mergeTabReviewPatchResponse,
  parseUrnTabReviewResponse,
  resolveTabReviewButtonLoading,
  reviewLookupKey,
  reviewStatusLabel,
} from "./urnTabReview";
import {
  hasMeaningfulAdminComment,
  hasMeaningfulAdminSectionReviewContent,
  parseSectionComment,
  stripHtmlToPlainText,
} from "./processSectionComments";

const baseRow = (
  tabKey: string,
  stepId: number | null,
  reviewStatus: 0 | 1 | 2,
  rejectionRemarks: string | null = null
) => ({
  tabKey,
  stepId,
  reviewStatus,
  rejectionRemarks,
  reviewedBy: null,
  reviewedAt: null,
});

describe("urnTabReview — Quick View gating", () => {
  it("disables both Resend and Submit when reviews incomplete", () => {
    expect(deriveQuickViewActions(null)).toEqual({
      disableBoth: true,
      enableResend: false,
      enableSubmitFinal: false,
    });
    expect(
      deriveQuickViewActions({
        totalRequired: 8,
        pending: 2,
        approved: 5,
        rejected: 1,
        allReviewed: false,
        allApproved: false,
        hasRejection: true,
      })
    ).toEqual({ disableBoth: true, enableResend: false, enableSubmitFinal: false });
  });

  it("enables Resend only when all reviewed and any rejection", () => {
    expect(
      deriveQuickViewActions({
        totalRequired: 8,
        pending: 0,
        approved: 6,
        rejected: 2,
        allReviewed: true,
        allApproved: false,
        hasRejection: true,
      })
    ).toEqual({ disableBoth: false, enableResend: true, enableSubmitFinal: false });
  });

  it("enables Submit only when all reviewed and all approved", () => {
    expect(
      deriveQuickViewActions({
        totalRequired: 8,
        pending: 0,
        approved: 8,
        rejected: 0,
        allReviewed: true,
        allApproved: true,
        hasRejection: false,
      })
    ).toEqual({ disableBoth: false, enableResend: false, enableSubmitFinal: true });
  });

  it("does not enable Resend when all approved", () => {
    expect(
      deriveQuickViewActions({
        totalRequired: 3,
        pending: 0,
        approved: 3,
        rejected: 0,
        allReviewed: true,
        allApproved: true,
        hasRejection: false,
      }).enableResend
    ).toBe(false);
  });
});

describe("urnTabReview — admin tab review action visibility", () => {
  it("uncertified: allows approve/reject only at status 4 with api canReview", () => {
    expect(canShowUncertifiedAdminTabReviewActions(4, true, false)).toBe(true);
    expect(canShowUncertifiedAdminTabReviewActions(4, false, false)).toBe(false);
    expect(canShowUncertifiedAdminTabReviewActions(6, true, false)).toBe(false);
    expect(canShowUncertifiedAdminTabReviewActions(5, true, false)).toBe(false);
    expect(canShowUncertifiedAdminTabReviewActions(4, true, true)).toBe(false);
  });

  it("renew: allows approve/reject only at status 15 with api canReview", () => {
    expect(canShowRenewAdminTabReviewActions(15, true, false)).toBe(true);
    expect(canShowRenewAdminTabReviewActions(15, false, false)).toBe(false);
    expect(canShowRenewAdminTabReviewActions(17, true, false)).toBe(false);
    expect(canShowRenewAdminTabReviewActions(16, true, false)).toBe(false);
    expect(canShowRenewAdminTabReviewActions(11, true, false)).toBe(false);
    expect(canShowRenewAdminTabReviewActions(15, true, true)).toBe(false);
  });
});

describe("urnTabReview — process tab keys", () => {
  it("includes seven process tabs (excludes quick-view, payment, site-visits)", () => {
    expect(ADMIN_PROCESS_TAB_KEYS).toHaveLength(7);
    expect(ADMIN_PROCESS_TAB_KEYS).not.toContain("quick-view");
    expect(ADMIN_PROCESS_TAB_KEYS).not.toContain("payment");
    expect(ADMIN_PROCESS_TAB_KEYS).not.toContain("site-visits");
    expect(ADMIN_PROCESS_TAB_KEYS).toContain("product-design");
    expect(ADMIN_PROCESS_TAB_KEYS).toContain("innovation");
  });
});

describe("urnTabReview — review lookup and status", () => {
  it("reviewLookupKey distinguishes tab and raw-material step", () => {
    expect(reviewLookupKey("product-design", null)).toBe("product-design:null");
    expect(reviewLookupKey("raw-materials", 3)).toBe("raw-materials:3");
    expect(reviewLookupKey("raw-materials", 3)).not.toBe(reviewLookupKey("raw-materials", 4));
  });

  it("getTabReviewStatus defaults to pending (0)", () => {
    const map = buildReviewStatusMap([
      baseRow("product-design", null, 1),
    ]);
    expect(getTabReviewStatus(map, "product-design", null)).toBe(1);
    expect(getTabReviewStatus(map, "product-performance", null)).toBe(0);
  });

  it("reviewStatusLabel maps codes", () => {
    expect(reviewStatusLabel(0)).toBe("Pending");
    expect(reviewStatusLabel(1)).toBe("Approved");
    expect(reviewStatusLabel(2)).toBe("Rejected");
  });

  it("getTabRejectionRemarks returns trimmed text or null", () => {
    const map = buildReviewStatusMap([
      baseRow("product-design", null, 2, "  test back  "),
    ]);
    expect(getTabRejectionRemarks(map, "product-design", null)).toBe("test back");
    expect(getTabRejectionRemarks(map, "product-performance", null)).toBeNull();
  });
});

describe("urnTabReview — raw materials aggregate", () => {
  it("prefers rejected over pending over approved", () => {
    const rejected = buildReviewStatusMap([
      baseRow("raw-materials", 1, 1),
      baseRow("raw-materials", 2, 2),
    ]);
    expect(aggregateRawMaterialsTabStatus(rejected, [1, 2])).toBe(2);

    const pending = buildReviewStatusMap([
      baseRow("raw-materials", 1, 1),
      baseRow("raw-materials", 2, 0),
    ]);
    expect(aggregateRawMaterialsTabStatus(pending, [1, 2])).toBe(0);

    const approved = buildReviewStatusMap([
      baseRow("raw-materials", 1, 1),
      baseRow("raw-materials", 2, 1),
    ]);
    expect(aggregateRawMaterialsTabStatus(approved, [1, 2])).toBe(1);
  });

  it("returns null when no visible steps", () => {
    const map = buildReviewStatusMap([]);
    expect(aggregateRawMaterialsTabStatus(map, [])).toBeNull();
  });

  it("only considers visible steps from category CSV", () => {
    const map = buildReviewStatusMap([
      baseRow("raw-materials", 1, 2),
      baseRow("raw-materials", 5, 0),
    ]);
    expect(aggregateRawMaterialsTabStatus(map, [1])).toBe(2);
    expect(aggregateRawMaterialsTabStatus(map, [5])).toBe(0);
  });
});

describe("urnTabReview — API response parsing", () => {
  it("parseUrnTabReviewResponse reads wrapped payload", () => {
    const parsed = parseUrnTabReviewResponse({
      success: true,
      data: {
        urnNo: "URN-1",
        urnStatus: 4,
        canReview: true,
        visibleRawMaterialSteps: [1, 2],
        reviews: [{ tabKey: "product-design", stepId: null, reviewStatus: 0 }],
        summary: {
          totalRequired: 1,
          pending: 1,
          approved: 0,
          rejected: 0,
          allReviewed: false,
          allApproved: false,
          hasRejection: false,
        },
      },
    });
    expect(parsed?.urnNo).toBe("URN-1");
    expect(parsed?.canReview).toBe(true);
    expect(parsed?.visibleRawMaterialSteps).toEqual([1, 2]);
  });

  it("parseUrnTabReviewResponse supports snake_case fields", () => {
    const parsed = parseUrnTabReviewResponse({
      urn_no: "URN-2",
      urn_status: 4,
      can_review: false,
      visible_raw_material_steps: [3],
      reviews: [
        {
          tab_key: "raw-materials",
          step_id: 3,
          review_status: 2,
          rejection_remarks: "Needs fix",
        },
      ],
      summary: {
        total_required: 1,
        all_reviewed: true,
        all_approved: false,
        has_rejection: true,
      },
    });
    expect(parsed?.urnNo).toBe("URN-2");
    expect(parsed?.canReview).toBe(false);
    expect(parsed?.reviews[0]?.reviewStatus).toBe(2);
    expect(parsed?.reviews[0]?.rejectionRemarks).toBe("Needs fix");
  });

  it("returns null when urnNo missing", () => {
    expect(parseUrnTabReviewResponse({})).toBeNull();
    expect(parseUrnTabReviewResponse({ data: {} })).toBeNull();
  });
});

describe("urnTabReview — merge PATCH response", () => {
  it("updates matching review row and summary", () => {
    const current = parseUrnTabReviewResponse({
      urnNo: "URN-X",
      urnStatus: 4,
      canReview: true,
      reviews: [baseRow("product-design", null, 0)],
      summary: {
        totalRequired: 1,
        pending: 1,
        approved: 0,
        rejected: 0,
        allReviewed: false,
        allApproved: false,
        hasRejection: false,
      },
    })!;
    const merged = mergeTabReviewPatchResponse(current, {
      review: { tabKey: "product-design", stepId: null, reviewStatus: 1 },
      summary: {
        pending: 0,
        approved: 1,
        allReviewed: true,
        allApproved: true,
        hasRejection: false,
      },
    });
    expect(getTabReviewStatus(buildReviewStatusMap(merged.reviews), "product-design", null)).toBe(1);
    expect(merged.summary.allApproved).toBe(true);
  });
});

describe("urnTabReview — per-button loading", () => {
  it("shows spinner only on Approve when approving this section", () => {
    const submitting = {
      lookupKey: reviewLookupKey("product-design", null),
      decision: "approved" as const,
    };
    expect(resolveTabReviewButtonLoading(submitting, "product-design", null)).toEqual({
      submittingApprove: true,
      submittingReject: false,
      busy: true,
    });
    expect(resolveTabReviewButtonLoading(submitting, "product-performance", null)).toEqual({
      submittingApprove: false,
      submittingReject: false,
      busy: false,
    });
  });

  it("shows spinner only on Reject when rejecting this section", () => {
    const submitting = {
      lookupKey: reviewLookupKey("raw-materials", 2),
      decision: "rejected" as const,
    };
    expect(resolveTabReviewButtonLoading(submitting, "raw-materials", 2)).toEqual({
      submittingApprove: false,
      submittingReject: true,
      busy: true,
    });
    expect(resolveTabReviewButtonLoading(submitting, "raw-materials", 3)).toEqual({
      submittingApprove: false,
      submittingReject: false,
      busy: false,
    });
  });

  it("no loading when submitting is null", () => {
    expect(resolveTabReviewButtonLoading(null, "product-design", null)).toEqual({
      submittingApprove: false,
      submittingReject: false,
      busy: false,
    });
  });
});

describe("reject flow — admin comment validation helpers", () => {
  it("hasMeaningfulAdminComment requires non-empty plain text", () => {
    expect(hasMeaningfulAdminComment("")).toBe(false);
    expect(hasMeaningfulAdminComment("<p></p>")).toBe(false);
    expect(hasMeaningfulAdminComment("<p>test back</p>")).toBe(true);
    expect(hasMeaningfulAdminComment("plain comment")).toBe(true);
  });

  it("stripHtmlToPlainText strips tags for rejection payload", () => {
    expect(stripHtmlToPlainText("<p>test back</p>")).toBe("test back");
    expect(stripHtmlToPlainText("")).toBe("");
  });

  it("parseSectionComment splits technical advise block", () => {
    const packed = `Main comment\n\n---TECHNICAL_ADVISE---\n\nTech note`;
    const { commentHtml, technicalHtml } = parseSectionComment(packed);
    expect(stripHtmlToPlainText(commentHtml)).toBe("Main comment");
    expect(stripHtmlToPlainText(technicalHtml)).toBe("Tech note");
  });

  it("hasMeaningfulAdminSectionReviewContent detects any review field", () => {
    expect(
      hasMeaningfulAdminSectionReviewContent({
        commentHtml: "",
        technicalHtml: "<p>Tech only</p>",
        credits: "",
        maxCredits: "",
      })
    ).toBe(true);
    expect(
      hasMeaningfulAdminSectionReviewContent(
        { commentHtml: "", technicalHtml: "", credits: "5", maxCredits: "" },
        { includeCredits: true }
      )
    ).toBe(true);
    expect(
      hasMeaningfulAdminSectionReviewContent({
        commentHtml: "<p></p>",
        technicalHtml: "",
        credits: "",
        maxCredits: "",
      })
    ).toBe(false);
  });
});

describe("urnTabReview — toast messages", () => {
  it("uses the section name instead of generic section approved text", () => {
    expect(
      formatUrnTabReviewToastMessage("raw-materials", "approved", { stepId: 12 })
    ).toBe("Raw Materials approved.");
    expect(formatUrnTabReviewToastMessage("product-design", "approved")).toBe(
      "Product Design approved."
    );
    expect(formatUrnTabReviewToastMessage("manufacturing-process", "rejected")).toBe(
      "Manufacturing Process rejected."
    );
  });

  it("prefers API required tab label when available", () => {
    expect(
      formatUrnTabReviewToastMessage("raw-materials", "approved", {
        stepId: 12,
        requiredTabs: [
          {
            tabKey: "raw-materials",
            stepId: 12,
            label: "Utilization of Alternative Raw Materials",
          },
        ],
      })
    ).toBe("Utilization of Alternative Raw Materials approved.");
  });
});
