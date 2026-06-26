import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  api: {
    get: vi.fn(),
  },
}));

import { api } from "@/lib/api";
import {
  fetchSustainabilityContributions,
  parseSustainabilityContributionsResponse,
} from "./sustainabilityContributionsApi";

describe("parseSustainabilityContributionsResponse", () => {
  it("parses standalone widget shape", () => {
    const parsed = parseSustainabilityContributionsResponse({
      title: "Sustainability Contributions",
      subtitle: "Environmental impact from certified products",
      items: [
        { key: "energySaved", label: "Energy Saved", percent: 85, color: "#22C55E" },
        { key: "waterSaved", label: "Water Saved", percent: 72, color: "#3B82F6" },
      ],
    });

    expect(parsed.title).toBe("Sustainability Contributions");
    expect(parsed.items).toEqual([
      { key: "energySaved", label: "Energy Saved", percent: 85, color: "#22C55E" },
      { key: "waterSaved", label: "Water Saved", percent: 72, color: "#3B82F6" },
    ]);
  });

  it("reads data.sustainabilityContributions from overview envelope", () => {
    const parsed = parseSustainabilityContributionsResponse({
      data: {
        sustainabilityContributions: {
          items: [{ key: "carbonOffset", label: "Carbon Offset", percent: 92, color: "#4ADE80" }],
        },
      },
    });

    expect(parsed.items).toHaveLength(1);
    expect(parsed.items[0]?.percent).toBe(92);
  });

  it("clamps percent to 0–100 and applies default colors by key", () => {
    const parsed = parseSustainabilityContributionsResponse({
      items: [
        { key: "recyclability", label: "Recyclability", percent: 150 },
        { key: "energySaved", label: "Energy Saved", percent: -5 },
      ],
    });

    expect(parsed.items[0]?.percent).toBe(100);
    expect(parsed.items[0]?.color).toBe("#8B5CF6");
    expect(parsed.items[1]?.percent).toBe(0);
    expect(parsed.items[1]?.color).toBe("#22C55E");
  });
});

describe("fetchSustainabilityContributions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls sustainability-contributions endpoint with scope filters", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: {
        data: {
          items: [{ key: "energySaved", label: "Energy Saved", percent: 85, color: "#22C55E" }],
        },
      },
    });

    const result = await fetchSustainabilityContributions({
      categoryId: "cat-1",
      region: "south",
    });

    expect(api.get).toHaveBeenCalledWith("/admin/dashboard/sustainability-contributions", {
      params: { categoryId: "cat-1", region: "south" },
    });
    expect(result.items).toHaveLength(1);
  });
});
