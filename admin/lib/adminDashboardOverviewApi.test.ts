import { describe, expect, it } from "vitest";
import {
  formatDashboardOverviewAmount,
  parseDashboardOverviewResponse,
} from "@/lib/adminDashboardOverviewApi";

describe("adminDashboardOverviewApi", () => {
  it("parses overview envelope with paid/pending payment status only", () => {
    const parsed = parseDashboardOverviewResponse({
      success: true,
      data: {
        appliedFilters: { region: "north" },
        kpiCards: {
          transactions: {
            key: "transactions",
            label: "Transactions",
            value: 10,
            subMetrics: { paid: 8, pending: 2 },
          },
        },
        paymentStatus: {
          total: 10,
          items: [
            { key: "paid", label: "Paid", count: 8, percent: 80 },
            { key: "pending", label: "Pending", count: 2, percent: 20 },
            { key: "overdue", label: "Overdue", count: 99, percent: 99 },
          ],
          chart: [
            { key: "paid", label: "Paid", count: 8, percent: 80 },
            { key: "pending", label: "Pending", count: 2, percent: 20 },
          ],
        },
        recentPayments: [
          {
            transactionId: "TXN-1",
            companyName: "Acme",
            urnNo: "URN-1",
            paymentTypeLabel: "Registration",
            paymentModeLabel: "UPI",
            amount: 5000,
            currency: "INR",
            date: "2026-06-01",
            status: "paid",
            statusLabel: "Paid",
          },
        ],
        recentApplications: [],
        alerts: [{ key: "pending", label: "5 new applications pending", count: 5, severity: "warning" }],
        charts: {
          products: { urnPipeline: [], categoryCertified: [] },
          trends: { monthlyCertified: [], monthlySubmissions: [], onlineOffline: [] },
        },
      },
    });

    expect(parsed.paymentStatus.items).toHaveLength(2);
    expect(parsed.paymentStatus.items.every((i) => i.key === "paid" || i.key === "pending")).toBe(true);
    expect(parsed.recentPayments[0]?.statusLabel).toBe("Paid");
    expect(parsed.kpiCards.transactions.subMetrics.paid).toBe(8);
    expect(parsed.alerts[0]?.count).toBe(5);
  });

  it("parses certification funnel with hub-style stages and metrics", () => {
    const parsed = parseDashboardOverviewResponse({
      success: true,
      data: {
        kpiCards: {
          certificationSuccessRate: {
            key: "certificationSuccessRate",
            label: "Rate",
            value: 99,
            subMetrics: {},
          },
        },
        paymentStatus: { total: 0, items: [], chart: [] },
        recentPayments: [],
        recentApplications: [],
        alerts: [],
        charts: {
          products: {
            certificationFunnel: {
              chart: [
                { stage: "Profile Registered", count: 8, color: "#27AE60" },
                { stage: "Certified", count: 2, color: "#27AE60" },
              ],
              metrics: { conversion: 25, avgDays: 20 },
            },
            urnPipeline: [
              { key: "eoi", label: "EOI Submitted", order: 1, count: 37 },
              { key: "certified", label: "Certified", order: 6, count: 36 },
            ],
            categoryCertified: [],
          },
          trends: { monthlyCertified: [], monthlySubmissions: [], onlineOffline: [] },
        },
      },
    });

    expect(parsed.charts.products.certificationFunnel.stages[0]?.count).toBe(8);
    expect(parsed.charts.products.certificationFunnel.stages[0]?.stage).toBe("Profile Registered");
    expect(parsed.charts.products.certificationFunnel.metrics.conversion).toBe(25);
    expect(parsed.charts.products.certificationFunnel.metrics.avgDays).toBe(20);
  });

  it("parses certification timing from overview payload", () => {
    const parsed = parseDashboardOverviewResponse({
      success: true,
      data: {
        kpiCards: {},
        paymentStatus: { total: 0, items: [], chart: [] },
        recentPayments: [],
        recentApplications: [],
        alerts: [],
        certificationTiming: {
          timeAtStage: {
            title: "Time at Stage",
            subtitle: "Average days spent at each stage",
            unit: "days",
            stages: [{ key: "profile", label: "Profile", order: 1, avgDays: 3, sampleCount: 8 }],
          },
          avgTimeToCertification: {
            title: "Avg. Time to Certification",
            subtitle: "End-to-end processing duration",
            unit: "days",
            avgDays: 20,
            sampleCount: 8,
            breakdown: [{ key: "technical", label: "Technical", order: 1, avgDays: 12, sampleCount: 8 }],
          },
        },
        charts: {
          products: { urnPipeline: [], categoryCertified: [] },
          trends: { monthlyCertified: [], monthlySubmissions: [], onlineOffline: [] },
        },
      },
    });

    expect(parsed.certificationTiming.timeAtStage.stages[0]?.avgDays).toBe(3);
    expect(parsed.certificationTiming.avgTimeToCertification.avgDays).toBe(20);
    expect(parsed.certificationTiming.avgTimeToCertification.breakdown[0]?.label).toBe("Technical");
  });

  it("parses rejection trend from charts.rejectionTrend", () => {
    const parsed = parseDashboardOverviewResponse({
      success: true,
      data: {
        kpiCards: {},
        paymentStatus: { total: 0, items: [], chart: [] },
        recentPayments: [],
        recentApplications: [],
        alerts: [],
        charts: {
          products: { urnPipeline: [], categoryCertified: [] },
          trends: { monthlyCertified: [], monthlySubmissions: [], onlineOffline: [] },
          rejectionTrend: {
            title: "Rejection Trend",
            subtitle: "Monthly rejected product volume",
            granularity: "monthly",
            totals: { rejectedInRange: 2, totalRejected: 5 },
            chart: [
              { label: "Feb", year: 2026, month: 2, count: 1 },
              { label: "Mar", year: 2026, month: 3, count: 1 },
            ],
            yAxis: { min: 0, suggestedMax: 1 },
          },
        },
      },
    });

    expect(parsed.charts.rejectionTrend.chart).toHaveLength(2);
    expect(parsed.charts.rejectionTrend.yAxis.suggestedMax).toBe(1);
    expect(parsed.charts.rejectionTrend.totals.rejectedInRange).toBe(2);
  });

  it("parses sustainability contributions from overview payload", () => {
    const parsed = parseDashboardOverviewResponse({
      success: true,
      data: {
        kpiCards: {},
        paymentStatus: { total: 0, items: [], chart: [] },
        recentPayments: [],
        recentApplications: [],
        alerts: [],
        sustainabilityContributions: {
          title: "Sustainability Contributions",
          subtitle: "Environmental impact from certified products",
          items: [
            { key: "energySaved", label: "Energy Saved", percent: 85, color: "#22C55E" },
            { key: "carbonOffset", label: "Carbon Offset", percent: 92, color: "#4ADE80" },
          ],
        },
        charts: {
          products: { urnPipeline: [], categoryCertified: [] },
          trends: { monthlyCertified: [], monthlySubmissions: [], onlineOffline: [] },
        },
      },
    });

    expect(parsed.sustainabilityContributions.items).toHaveLength(2);
    expect(parsed.sustainabilityContributions.items[0]?.label).toBe("Energy Saved");
    expect(parsed.sustainabilityContributions.items[1]?.percent).toBe(92);
  });

  it("parses visitor analytics from overview payload", () => {
    const parsed = parseDashboardOverviewResponse({
      success: true,
      data: {
        kpiCards: {},
        paymentStatus: { total: 0, items: [], chart: [] },
        recentPayments: [],
        recentApplications: [],
        alerts: [],
        visitorAnalytics: {
          title: "Visitor Analytics",
          subtitle: "Platform traffic and engagement",
          series: [{ key: "pageViews", label: "Page Views", color: "#3B82F6" }],
          chart: [{ label: "Jan", pageViews: 12, visitors: 4, signUps: 1 }],
          yAxis: { min: 0, suggestedMax: 20 },
        },
        charts: {
          products: { urnPipeline: [], categoryCertified: [] },
          trends: { monthlyCertified: [], monthlySubmissions: [], onlineOffline: [] },
        },
      },
    });

    expect(parsed.visitorAnalytics.chart).toHaveLength(1);
    expect(parsed.visitorAnalytics.yAxis.suggestedMax).toBe(20);
    expect(parsed.visitorAnalytics.chart[0]?.pageViews).toBe(12);
  });

  it("formats INR amounts", () => {
    expect(formatDashboardOverviewAmount(105000)).toBe("₹1,05,000");
  });
});
