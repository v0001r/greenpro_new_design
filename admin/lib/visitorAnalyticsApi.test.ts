import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  api: {
    get: vi.fn(),
  },
}));

import { api } from "@/lib/api";
import {
  fetchVisitorAnalytics,
  formatVisitorAnalyticsAxis,
  parseVisitorAnalyticsResponse,
  visitorAnalyticsYAxisConfig,
} from "./visitorAnalyticsApi";

describe("parseVisitorAnalyticsResponse", () => {
  it("parses standalone widget shape with series and chart", () => {
    const parsed = parseVisitorAnalyticsResponse({
      title: "Visitor Analytics",
      subtitle: "Platform traffic and engagement",
      series: [
        { key: "pageViews", label: "Page Views", color: "#3B82F6" },
        { key: "visitors", label: "Visitors", color: "#22C55E" },
        { key: "signUps", label: "Sign-ups", color: "#8B5CF6" },
      ],
      chart: [
        { label: "Jan", pageViews: 12, visitors: 4, signUps: 1 },
        { label: "Feb", pageViews: 15, visitors: 5, signUps: 0 },
      ],
      yAxis: { min: 0, suggestedMax: 20 },
    });

    expect(parsed.series).toHaveLength(3);
    expect(parsed.chart[0]?.pageViews).toBe(12);
    expect(parsed.yAxis.suggestedMax).toBe(20);
  });

  it("reads data.visitorAnalytics from overview envelope", () => {
    const parsed = parseVisitorAnalyticsResponse({
      data: {
        visitorAnalytics: {
          chart: [{ label: "Mar", pageViews: 100, visitors: 40, signUps: 3 }],
          yAxis: { min: 0, suggestedMax: 100 },
        },
      },
    });

    expect(parsed.chart).toHaveLength(1);
    expect(parsed.yAxis.suggestedMax).toBe(100);
  });

  it("normalizes signups key aliases on chart rows", () => {
    const parsed = parseVisitorAnalyticsResponse({
      chart: [{ label: "Jan", page_views: 8, visitors: 2, signups: 1 }],
    });

    expect(parsed.chart[0]).toEqual({
      label: "Jan",
      pageViews: 8,
      visitors: 2,
      signUps: 1,
    });
  });
});

describe("visitorAnalyticsYAxisConfig", () => {
  it("uses integer ticks for small max values", () => {
    expect(visitorAnalyticsYAxisConfig(5)).toEqual({
      domain: [0, 5],
      ticks: [0, 1, 2, 3, 4, 5],
    });
  });

  it("uses five evenly spaced ticks for large max values", () => {
    expect(visitorAnalyticsYAxisConfig(20000)).toEqual({
      domain: [0, 20000],
      ticks: [0, 5000, 10000, 15000, 20000],
    });
  });

  it("rounds peak values up to a clean axis max", () => {
    expect(visitorAnalyticsYAxisConfig(18500)).toEqual({
      domain: [0, 20000],
      ticks: [0, 5000, 10000, 15000, 20000],
    });
  });
});

describe("formatVisitorAnalyticsAxis", () => {
  it("formats axis values without grouping", () => {
    expect(formatVisitorAnalyticsAxis(12500)).toBe("12500");
    expect(formatVisitorAnalyticsAxis(5000)).toBe("5000");
  });
});

describe("fetchVisitorAnalytics", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls visitor-analytics endpoint with trend filters", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: {
        data: {
          chart: [{ label: "Jan", pageViews: 1, visitors: 1, signUps: 0 }],
          yAxis: { min: 0, suggestedMax: 5 },
        },
      },
    });

    await fetchVisitorAnalytics({
      period: "this_year",
      year: 2026,
      granularity: "monthly",
    });

    expect(api.get).toHaveBeenCalledWith("/admin/dashboard/visitor-analytics", {
      params: { period: "this_year", year: 2026, granularity: "monthly" },
    });
  });
});
