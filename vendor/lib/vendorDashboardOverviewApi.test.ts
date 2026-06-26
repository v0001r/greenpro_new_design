import { describe, expect, it } from "vitest";
import {
  formatVendorActivityRelativeTime,
  formatVendorKpiValue,
  parseVendorDashboardOverviewResponse,
} from "./vendorDashboardOverviewApi";

describe("parseVendorDashboardOverviewResponse", () => {
  it("parses overview payload with all sections", () => {
    const parsed = parseVendorDashboardOverviewResponse({
      kpiCards: [
        {
          key: "paymentsDue",
          label: "Payments Due",
          value: 145000,
          trendPercent: -3,
          trendDirection: "down",
          format: "currency",
          currency: "INR",
          subLabel: "3 pending invoices",
        },
      ],
      registrationCertificationTrend: {
        chart: [{ label: "Apr", registrations: 10, certifications: 4 }],
        yAxis: { min: 0, suggestedMax: 24 },
      },
      productStatus: {
        items: [{ key: "certified", label: "Certified", count: 38, color: "#16A34A" }],
      },
      productsByCategory: {
        items: [{ label: "Cement", count: 32 }],
      },
      recentEois: {
        items: [
          {
            eoiNo: "EOI-2024-0045",
            urnNo: "URN-2024-001",
            productName: "Eco Cement Grade A",
            categoryName: "Cement",
            date: "2024-03-15",
            statusLabel: "Under Review",
          },
        ],
      },
      recentActivity: {
        items: [{ key: "a1", text: "Payment received", relativeTime: "1 day ago", type: "success" }],
      },
    });

    expect(parsed.kpiCards[0]?.subLabel).toBe("3 pending invoices");
    expect(parsed.registrationCertificationTrend.chart[0]?.registrations).toBe(10);
    expect(parsed.productStatus.items).toHaveLength(1);
    expect(parsed.recentEois.items[0]?.eoiNo).toBe("EOI-2024-0045");
    expect(parsed.recentEois.items[0]?.urn).toBe("URN-2024-001");
    expect(parsed.recentActivity.items[0]?.type).toBe("success");
  });
});

describe("formatVendorKpiValue", () => {
  it("formats currency KPI values in INR", () => {
    expect(
      formatVendorKpiValue({
        key: "paymentsDue",
        label: "Payments Due",
        value: 145000,
        trendPercent: null,
        trendDirection: "flat",
        format: "currency",
        currency: "INR",
      })
    ).toBe("₹1,45,000");
  });
});

describe("formatVendorActivityRelativeTime", () => {
  it("formats recent timestamps as relative labels", () => {
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    expect(formatVendorActivityRelativeTime(twoHoursAgo)).toBe("2 hours ago");
  });

  it("uses preformatted relativeTime when provided", () => {
    const parsed = parseVendorDashboardOverviewResponse({
      recentActivity: {
        items: [
          {
            activity: "EOI submitted",
            created_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
          },
        ],
      },
    });

    expect(parsed.recentActivity.items[0]?.relativeTime).toBe("5 hours ago");
  });
});
