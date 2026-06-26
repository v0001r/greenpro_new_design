import { describe, expect, it } from "vitest";
import {
  formatDashboardKpiMainValue,
  formatDashboardKpiSubText,
  parseDashboardKpiCardsResponse,
} from "@/lib/adminDashboardKpiCardsApi";

describe("adminDashboardKpiCardsApi", () => {
  it("parses envelope response", () => {
    const parsed = parseDashboardKpiCardsResponse({
      success: true,
      data: {
        appliedFilters: { region: "north" },
        cards: {
          activeManufacturers: {
            key: "activeManufacturers",
            label: "Active manufacturers",
            value: 12,
            subMetrics: { registered: 20, verified: 12 },
          },
          certifiedProducts: {
            key: "certifiedProducts",
            label: "Certified products",
            value: 5,
            subMetrics: { totalRecords: 8, expired: 1 },
          },
          pendingApplications: {
            key: "pendingApplications",
            label: "Pending applications",
            value: 3,
            subMetrics: { eois: 2, productRequests: 1 },
          },
          transactions: {
            key: "transactions",
            label: "Transactions",
            value: 40,
            subMetrics: { paid: 30, overdue: 2 },
          },
          certificationSuccessRate: {
            key: "certificationSuccessRate",
            label: "Success rate",
            value: 60,
            subMetrics: { certified: 6, decided: 10 },
          },
          totalRevenue: {
            key: "totalRevenue",
            label: "Total revenue",
            value: 105000,
            subMetrics: { completedPayments: 12 },
          },
          pendingRenewals: {
            key: "pendingRenewals",
            label: "Pending renewals",
            value: 4,
            subMetrics: { renewalQueueItems: 4 },
          },
          expiredCertifications: {
            key: "expiredCertifications",
            label: "Expired certifications",
            value: 2,
            subMetrics: { requiresRenewal: 2 },
          },
        },
      },
    });

    expect(parsed.appliedFilters.region).toBe("north");
    expect(parsed.cards.activeManufacturers.value).toBe(12);
    expect(parsed.cards.totalRevenue.currency).toBe("INR");
    expect(parsed.cards.totalRevenue.value).toBe(105000);
  });

  it("formats main values for rate and revenue", () => {
    const cards = parseDashboardKpiCardsResponse({
      data: {
        cards: {
          certificationSuccessRate: { value: 60, label: "Rate", key: "x", subMetrics: {} },
          totalRevenue: { value: 105000, label: "Revenue", key: "y", subMetrics: {} },
        },
      },
    }).cards;

    expect(formatDashboardKpiMainValue("certificationSuccessRate", cards.certificationSuccessRate)).toBe(
      "60%"
    );
    expect(formatDashboardKpiMainValue("totalRevenue", cards.totalRevenue)).toBe("₹1,05,000");
  });

  it("formats sub-metrics footers", () => {
    expect(
      formatDashboardKpiSubText("activeManufacturers", { registered: 10, verified: 7 })
    ).toBe("10 registered · 7 verified");
    expect(formatDashboardKpiSubText("transactions", { paid: 8, pending: 2 })).toBe(
      "8 paid · 2 pending"
    );
    expect(formatDashboardKpiSubText("expiredCertifications", {})).toBe(
      "Requires immediate renewal action"
    );
  });
});
