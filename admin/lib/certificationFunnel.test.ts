import { describe, expect, it } from "vitest";
import { parseDashboardKpiCardsObject } from "@/lib/adminDashboardKpiCardsApi";
import {
  buildCertificationFunnelFromOverviewContext,
  buildCertificationFunnelWidget,
  parseUrnPipelinePayload,
  resolveCertificationFunnelRaw,
} from "@/lib/certificationFunnel";

const HUB_FUNNEL_STAGES = [
  { stage: "Profile Registered", count: 8, color: "#27AE60" },
  { stage: "Documents Uploaded", count: 8, color: "#2ECC71" },
  { stage: "EOI Submitted", count: 19, color: "#58D68D" },
  { stage: "Payment Confirmed", count: 2, color: "#3498DB" },
  { stage: "Technical Review", count: 5, color: "#5DADE2" },
  { stage: "Verification Complete", count: 3, color: "#85C1E9" },
  { stage: "Final Review", count: 5, color: "#BB8FCE" },
  { stage: "Certified", count: 2, color: "#27AE60" },
];

describe("certificationFunnel", () => {
  it("builds hub-style stages from overview KPI context when explicit funnel is missing", () => {
    const kpiCards = parseDashboardKpiCardsObject({
      activeManufacturers: { value: 8, subMetrics: { registered: 8, verified: 6 } },
      certifiedProducts: { value: 2, subMetrics: { totalRecords: 8, expired: 0 } },
      pendingApplications: { value: 19, subMetrics: { eois: 19, productRequests: 0 } },
      transactions: { value: 2, subMetrics: { paid: 2, pending: 0 } },
      certificationSuccessRate: { value: 25, subMetrics: { certified: 2, decided: 8 } },
    });

    const widget = buildCertificationFunnelWidget(null, [], {
      kpiCards,
      statusCounts: {
        pending: 5,
        approved: 3,
        certified: 2,
        rejected: 0,
        expired: 0,
        total: 10,
      },
    });

    expect(widget.stages.map((s) => s.stage)).toEqual([
      "Profile Registered",
      "Documents Uploaded",
      "EOI Submitted",
      "Payment Confirmed",
      "Technical Review",
      "Verification Complete",
      "Final Review",
      "Certified",
    ]);
    expect(widget.stages[0]?.count).toBe(8);
    expect(widget.stages[2]?.count).toBe(19);
    expect(widget.stages[7]?.count).toBe(2);
    expect(widget.metrics.conversion).toBe(25);
  });

  it("prefers API funnel stages and metrics over KPI success rate", () => {
    const widget = buildCertificationFunnelWidget(
      {
        stages: HUB_FUNNEL_STAGES,
        metrics: { conversion: 25, avgDays: 20 },
      },
      [],
      { successRatePercent: 99 }
    );

    expect(widget.stages).toHaveLength(8);
    expect(widget.stages[2]?.count).toBe(19);
    expect(widget.stages[7]?.count).toBe(2);
    expect(widget.metrics.conversion).toBe(25);
    expect(widget.metrics.avgDays).toBe(20);
  });

  it("parses funnel stages from chart array", () => {
    const widget = buildCertificationFunnelWidget(
      {
        chart: HUB_FUNNEL_STAGES,
        metrics: { conversion: 25, avgDays: 20 },
      },
      []
    );

    expect(widget.stages[0]?.stage).toBe("Profile Registered");
    expect(widget.stages[0]?.count).toBe(8);
    expect(widget.metrics.avgDays).toBe(20);
  });

  it("does not use urn pipeline labels for certification funnel", () => {
    const widget = buildCertificationFunnelWidget(null, [
      { key: "eoi", label: "EOI Submitted", order: 1, count: 37 },
      { key: "certified", label: "Certified", order: 6, count: 36 },
    ]);

    expect(widget.stages).toHaveLength(0);
  });

  it("resolves certification funnel from snake_case and charts root", () => {
    const resolved = resolveCertificationFunnelRaw(
      {},
      {
        certification_funnel: {
          chart: [{ label: "Profile Registered", count: 8 }],
        },
      },
      {}
    );

    expect(resolved).toEqual({
      chart: [{ label: "Profile Registered", count: 8 }],
    });
  });

  it("reads metrics from urn pipeline object payload", () => {
    const { steps, metrics } = parseUrnPipelinePayload({
      steps: [
        { key: "profile", label: "Profile Registered", order: 1, count: 8 },
        { key: "certified", label: "Certified", order: 8, count: 2 },
      ],
      metrics: { avgTimeToCertification: 20, conversion: 25 },
    });

    const widget = buildCertificationFunnelWidget(
      { chart: steps.map((s) => ({ label: s.label, count: s.count })) },
      [],
      { extraMetrics: metrics }
    );

    expect(steps).toHaveLength(2);
    expect(widget.metrics.avgDays).toBe(20);
    expect(widget.metrics.conversion).toBe(25);
  });

  it("builds overview context stages with hub labels", () => {
    const stages = buildCertificationFunnelFromOverviewContext({
      kpiCards: parseDashboardKpiCardsObject({
        activeManufacturers: { value: 8, subMetrics: { registered: 8 } },
        certifiedProducts: { value: 2, subMetrics: { totalRecords: 8 } },
        pendingApplications: { value: 19, subMetrics: { eois: 19 } },
        transactions: { value: 2, subMetrics: { paid: 2 } },
      }),
      statusCounts: {
        pending: 5,
        approved: 3,
        certified: 2,
        rejected: 0,
        expired: 0,
        total: 10,
      },
    });

    expect(stages[0]?.stage).toBe("Profile Registered");
    expect(stages[0]?.count).toBe(8);
    expect(stages[7]?.count).toBe(2);
  });
});
