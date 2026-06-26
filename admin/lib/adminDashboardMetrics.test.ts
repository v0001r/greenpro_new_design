import { describe, expect, it } from "vitest";
import {
  parseAdminDashboardMetricsResponse,
  parseManufacturersBlock,
} from "./adminDashboardMetrics";

describe("parseAdminDashboardMetricsResponse", () => {
  it("parses wrapped success payload", () => {
    const parsed = parseAdminDashboardMetricsResponse({
      success: true,
      message: "Admin dashboard metrics retrieved successfully",
      data: {
        totalManufacturers: 42,
        manufacturers: { verified: 30, unverified: 8, inactivePending: 4 },
        productSubmissions: { total: 156, totalUrns: 48 },
        certificationProgress: {
          byProductStatus: {
            pending: 80,
            approved: 12,
            certified: 50,
            rejected: 6,
            expired: 8,
          },
          byUrnStatus: [{ status: 0, label: "Proposal Pending", count: 10 }],
          summary: {
            certifiedProducts: 50,
            inCertificationPipeline: 90,
            proposalPending: 10,
            certificatePublished: 15,
          },
        },
        visibleSections: {
          manufacturers: true,
          products: false,
          certification: true,
        },
      },
    });

    expect(parsed.visibleSections.manufacturers).toBe(true);
    expect(parsed.visibleSections.products).toBe(false);
    expect(parsed.visibleSections.certification).toBe(true);
    expect(parsed.totalManufacturers).toBe(42);
    expect(parsed.manufacturers.verified).toBe(30);
    expect(parsed.productSubmissions.total).toBe(156);
    expect(parsed.productSubmissions.totalUrns).toBe(48);
    expect(parsed.certificationProgress.summary.certifiedProducts).toBe(50);
    expect(parsed.certificationProgress.byUrnStatus[0]?.label).toBe("Proposal Pending");
  });

  it("maps inactivePending (status 0) to unverified for admin lists", () => {
    const m = parseManufacturersBlock({
      verified: 10,
      inactivePending: 47,
      unverified: 0,
    });
    expect(m.unverified).toBe(47);
    expect(m.verified).toBe(10);
  });

  it("returns zeros for empty payload", () => {
    const parsed = parseAdminDashboardMetricsResponse({});
    expect(parsed.totalManufacturers).toBe(0);
    expect(parsed.certificationProgress.byUrnStatus).toEqual([]);
    expect(parsed.visibleSections).toEqual({
      manufacturers: true,
      products: true,
      certification: true,
    });
  });

  it("defaults visibleSections to all true when omitted (legacy API)", () => {
    const parsed = parseAdminDashboardMetricsResponse({
      data: { totalManufacturers: 1, manufacturers: {}, productSubmissions: {}, certificationProgress: {} },
    });
    expect(parsed.visibleSections).toEqual({
      manufacturers: true,
      products: true,
      certification: true,
    });
  });
});

describe("mergeDashboardVisibleSections", () => {
  it("intersects API and client flags for staff", async () => {
    const { mergeDashboardVisibleSections } = await import("./adminDashboardMetrics");
    expect(
      mergeDashboardVisibleSections(
        { manufacturers: true, products: true, certification: true },
        { manufacturers: false, products: true, certification: false }
      )
    ).toEqual({ manufacturers: false, products: true, certification: false });
  });

  it("returns all false for staff when API and client are missing", async () => {
    const { mergeDashboardVisibleSections } = await import("./adminDashboardMetrics");
    expect(mergeDashboardVisibleSections(null, null, { unrestrictedFallback: false })).toEqual({
      manufacturers: false,
      products: false,
      certification: false,
    });
  });
});
