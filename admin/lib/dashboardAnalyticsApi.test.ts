import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  api: {
    get: vi.fn(),
  },
}));

import { api } from "@/lib/api";
import {
  DASHBOARD_ANALYTICS_ENDPOINTS,
  fetchAllDashboardAnalyticsWidgets,
  parseDashboardAnalyticsResponse,
  parseRejectedProductsAnalyticsResponse,
  serializeDashboardAnalyticsFilters,
} from "./dashboardAnalyticsApi";

describe("parseDashboardAnalyticsResponse", () => {
  it("maps totals and chart with numeric normalization", () => {
    const parsed = parseDashboardAnalyticsResponse({
      message: "ok",
      data: {
        totals: {
          certified: "12",
          uncertified: null,
          misc: "NaN",
        },
        chart: [
          { key: "certified", label: "Certified", count: "9" },
          { key: "uncertified", label: "Uncertified", count: undefined },
        ],
      },
    });

    expect(parsed.totals).toEqual({
      certified: 12,
      uncertified: 0,
      misc: 0,
    });
    expect(parsed.chart).toEqual([
      { key: "certified", label: "Certified", count: 9 },
      { key: "uncertified", label: "Uncertified", count: 0 },
    ]);
  });

  it("returns zero-safe empty structures for missing payload", () => {
    const parsed = parseDashboardAnalyticsResponse({});
    expect(parsed).toEqual({ totals: {}, chart: [] });
  });
});

describe("parseRejectedProductsAnalyticsResponse", () => {
  it("parses reasons chart and monthly trend", () => {
    const parsed = parseRejectedProductsAnalyticsResponse({
      data: {
        totals: { total: 2 },
        trend: [
          { month: "Feb", count: 1 },
          { month: "Mar", count: "1" },
        ],
        chart: [
          { key: "incomplete_docs", label: "Incomplete documentation", count: 1 },
          { key: "failed_perf", label: "Failed performance criteria", count: 1 },
        ],
      },
    });

    expect(parsed.totals.total).toBe(2);
    expect(parsed.trend).toEqual([
      { month: "Feb", count: 1 },
      { month: "Mar", count: 1 },
    ]);
    expect(parsed.chart).toHaveLength(2);
  });
});

describe("serializeDashboardAnalyticsFilters", () => {
  it("serializes all selected filters to query params", () => {
    const params = serializeDashboardAnalyticsFilters({
      period: "this_quarter",
      year: 2026,
      month: 6,
      quarter: 2,
      productStatus: "pending",
      categoryId: "cat_123",
      region: "south",
      granularity: "weekly",
    });

    expect(params).toEqual({
      period: "this_quarter",
      year: 2026,
      month: 6,
      quarter: 2,
      productStatus: "pending",
      categoryId: "cat_123",
      region: "south",
      granularity: "weekly",
    });
  });
});

describe("fetchAllDashboardAnalyticsWidgets", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls all four endpoints with identical filters", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: {
        message: "ok",
        data: { totals: { total: 1 }, chart: [{ key: "k", label: "L", count: 1 }] },
      },
    });

    const filters = {
      period: "this_month" as const,
      year: 2026,
      region: "east" as const,
      categoryId: "category-1",
      granularity: "monthly" as const,
    };

    await fetchAllDashboardAnalyticsWidgets(filters);

    expect(api.get).toHaveBeenCalledTimes(4);
    const calls = vi.mocked(api.get).mock.calls;
    expect(calls[0]?.[0]).toBe(DASHBOARD_ANALYTICS_ENDPOINTS.certifiedVsUncertified);
    expect(calls[1]?.[0]).toBe(DASHBOARD_ANALYTICS_ENDPOINTS.verifiedVsUnverifiedManufacturers);
    expect(calls[2]?.[0]).toBe(DASHBOARD_ANALYTICS_ENDPOINTS.expiredProductsImpact);
    expect(calls[3]?.[0]).toBe(DASHBOARD_ANALYTICS_ENDPOINTS.rejectedProductsAnalytics);
    expect(calls.every(([, config]) => JSON.stringify(config?.params) === JSON.stringify(calls[0]?.[1]?.params))).toBe(
      true
    );
    expect(calls[0]?.[1]?.params).toEqual(filters);
  });
});
