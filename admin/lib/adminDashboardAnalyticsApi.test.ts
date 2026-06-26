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
  serializeDashboardAnalyticsFilters,
} from "./adminDashboardAnalyticsApi";

describe("adminDashboardAnalyticsApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("maps API response into typed totals and chart", () => {
    const parsed = parseDashboardAnalyticsResponse({
      message: "ok",
      data: {
        totals: { certified: "12", uncertified: 3 },
        chart: [
          { key: "certified", label: "Certified", count: "12" },
          { key: "uncertified", label: "Uncertified", count: 3 },
        ],
      },
    });

    expect(parsed.totals.certified).toBe(12);
    expect(parsed.totals.uncertified).toBe(3);
    expect(parsed.chart).toEqual([
      { key: "certified", label: "Certified", count: 12 },
      { key: "uncertified", label: "Uncertified", count: 3 },
    ]);
  });

  it("handles zero/empty payload defensively", () => {
    const parsed = parseDashboardAnalyticsResponse({
      data: {
        totals: { certified: null, rejected: undefined },
        chart: [{ key: "rejected", label: "", count: null }],
      },
    });

    expect(parsed.totals.certified).toBe(0);
    expect(parsed.totals.rejected).toBe(0);
    expect(parsed.chart).toEqual([{ key: "rejected", label: "rejected", count: 0 }]);
  });

  it("serializes filters to query params", () => {
    const params = serializeDashboardAnalyticsFilters({
      period: "this_month",
      year: 2026,
      month: 6,
      quarter: 2,
      productStatus: "active",
      categoryId: "cat-1",
      region: "north",
      granularity: "weekly",
    });

    expect(params).toEqual({
      period: "this_month",
      year: 2026,
      month: 6,
      quarter: 2,
      productStatus: "active",
      categoryId: "cat-1",
      region: "north",
      granularity: "weekly",
    });
  });

  it("calls all 4 endpoints with identical filters", async () => {
    const mockedGet = vi.mocked(api.get);
    mockedGet.mockResolvedValue({
      data: {
        message: "ok",
        data: { totals: { total: 1 }, chart: [{ key: "k", label: "K", count: 1 }] },
      },
    });

    const filters = {
      period: "this_year" as const,
      year: 2026,
      region: "west" as const,
      granularity: "monthly" as const,
    };
    await fetchAllDashboardAnalyticsWidgets(filters);

    const expectedParams = {
      period: "this_year",
      year: 2026,
      region: "west",
      granularity: "monthly",
    };

    const calledEndpoints = mockedGet.mock.calls.map((call) => call[0]);
    expect(calledEndpoints).toEqual(Object.values(DASHBOARD_ANALYTICS_ENDPOINTS));
    mockedGet.mock.calls.forEach((call) => {
      expect(call[1]).toEqual({ params: expectedParams });
    });
  });
});
