import { describe, expect, it } from "vitest";
import { parseCertificationTimingResponse } from "@/lib/certificationTimingApi";

const SAMPLE_TIMING = {
  timeAtStage: {
    title: "Time at Stage",
    subtitle: "Average days spent at each stage",
    unit: "days",
    stages: [
      { key: "profile", label: "Profile", order: 1, avgDays: 3, sampleCount: 8 },
      { key: "urn", label: "URN", order: 2, avgDays: 4, sampleCount: 8 },
      { key: "certified", label: "Certified", order: 7, avgDays: 6, sampleCount: 8 },
    ],
  },
  avgTimeToCertification: {
    title: "Avg. Time to Certification",
    subtitle: "End-to-end processing duration",
    unit: "days",
    avgDays: 20,
    sampleCount: 8,
    breakdown: [
      { key: "technical", label: "Technical", order: 1, avgDays: 12, sampleCount: 8 },
      { key: "audit", label: "Audit", order: 2, avgDays: 15, sampleCount: 8 },
      { key: "review", label: "Review", order: 3, avgDays: 22, sampleCount: 8 },
    ],
  },
};

describe("certificationTimingApi", () => {
  it("parses certificationTiming envelope", () => {
    const parsed = parseCertificationTimingResponse({
      success: true,
      data: { certificationTiming: SAMPLE_TIMING },
    });

    expect(parsed.timeAtStage.stages).toHaveLength(3);
    expect(parsed.timeAtStage.stages[0]?.label).toBe("Profile");
    expect(parsed.timeAtStage.stages[0]?.avgDays).toBe(3);
    expect(parsed.timeAtStage.stages[2]?.key).toBe("certified");
    expect(parsed.avgTimeToCertification.avgDays).toBe(20);
    expect(parsed.avgTimeToCertification.breakdown).toHaveLength(3);
    expect(parsed.avgTimeToCertification.breakdown[0]?.label).toBe("Technical");
  });

  it("sorts stages and breakdown by order", () => {
    const parsed = parseCertificationTimingResponse({
      data: {
        certificationTiming: {
          ...SAMPLE_TIMING,
          timeAtStage: {
            ...SAMPLE_TIMING.timeAtStage,
            stages: [
              { key: "certified", label: "Certified", order: 7, avgDays: 6, sampleCount: 8 },
              { key: "profile", label: "Profile", order: 1, avgDays: 3, sampleCount: 8 },
            ],
          },
        },
      },
    });

    expect(parsed.timeAtStage.stages[0]?.key).toBe("profile");
    expect(parsed.timeAtStage.stages[1]?.key).toBe("certified");
  });
});
