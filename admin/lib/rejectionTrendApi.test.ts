import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  api: {
    get: vi.fn(),
  },
}));

import { api } from "@/lib/api";
import {
  fetchRejectionTrend,
  parseRejectionTrendResponse,
  rejectionTrendYAxisConfig,
} from "./rejectionTrendApi";

describe("parseRejectionTrendResponse", () => {
  it("parses standalone widget shape with yAxis floor of 1", () => {
    const parsed = parseRejectionTrendResponse({
      title: "Rejection Trend",
      subtitle: "Monthly rejected product volume",
      granularity: "monthly",
      totals: { rejectedInRange: 2, totalRejected: 5 },
      chart: [
        { label: "Feb", year: 2026, month: 2, count: 1 },
        { label: "Mar", year: 2026, month: 3, count: 1 },
      ],
      yAxis: { min: 0, suggestedMax: 1 },
    });

    expect(parsed.totals).toEqual({ rejectedInRange: 2, totalRejected: 5 });
    expect(parsed.chart).toEqual([
      { label: "Feb", year: 2026, month: 2, count: 1 },
      { label: "Mar", year: 2026, month: 3, count: 1 },
    ]);
    expect(parsed.yAxis).toEqual({ min: 0, suggestedMax: 1 });
  });

  it("reads data.charts.rejectionTrend from overview envelope", () => {
    const parsed = parseRejectionTrendResponse({
      data: {
        charts: {
          rejectionTrend: {
            chart: [{ label: "Jan", year: 2026, month: 1, count: 3 }],
            yAxis: { min: 0, suggestedMax: 3 },
          },
        },
      },
    });

    expect(parsed.chart).toHaveLength(1);
    expect(parsed.yAxis.suggestedMax).toBe(3);
  });

  it("reads data.rejectionTrend from stats envelope", () => {
    const parsed = parseRejectionTrendResponse({
      data: {
        rejectionTrend: {
          chart: [{ label: "Apr", year: 2026, month: 4, count: 2 }],
        },
      },
    });

    expect(parsed.chart[0]?.label).toBe("Apr");
    expect(parsed.yAxis.suggestedMax).toBeGreaterThanOrEqual(1);
  });

  it("ensures suggestedMax is at least 1 when missing", () => {
    const parsed = parseRejectionTrendResponse({
      chart: [{ label: "Feb", count: 0 }],
    });

    expect(parsed.yAxis.suggestedMax).toBe(1);
  });
});

describe("rejectionTrendYAxisConfig", () => {
  it("uses fractional ticks when suggestedMax is 1", () => {
    expect(rejectionTrendYAxisConfig(1)).toEqual({
      domain: [0, 1],
      ticks: [0, 0.25, 0.5, 0.75, 1],
      allowDecimals: true,
    });
  });

  it("uses integer ticks for higher max values", () => {
    expect(rejectionTrendYAxisConfig(3)).toEqual({
      domain: [0, 3],
      ticks: [0, 1, 2, 3],
      allowDecimals: false,
    });
  });
});

describe("fetchRejectionTrend", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls rejection-trend endpoint with filter params", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: {
        data: {
          chart: [{ label: "Feb", year: 2026, month: 2, count: 1 }],
          yAxis: { min: 0, suggestedMax: 1 },
        },
      },
    });

    const result = await fetchRejectionTrend({
      period: "this_month",
      year: 2026,
      categoryId: "cat-1",
      region: "south",
      granularity: "monthly",
    });

    expect(api.get).toHaveBeenCalledWith("/admin/dashboard/rejection-trend", {
      params: {
        period: "this_month",
        year: 2026,
        categoryId: "cat-1",
        region: "south",
        granularity: "monthly",
      },
    });
    expect(result.chart).toHaveLength(1);
  });
});
