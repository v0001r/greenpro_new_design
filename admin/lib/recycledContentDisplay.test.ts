import { describe, expect, it } from "vitest";
import {
  RECYCLED_CONTENT_INTRO_DESCRIPTION,
  RECYCLED_CONTENT_PARAMETER_LABELS,
  formatRecycledContentMeasurementUnit,
} from "./recycledContentDisplay";

describe("recycledContentDisplay", () => {
  it("maps numeric unit ids to display labels", () => {
    expect(formatRecycledContentMeasurementUnit(1)).toBe("M³");
    expect(formatRecycledContentMeasurementUnit("2")).toBe("Kgs");
    expect(formatRecycledContentMeasurementUnit(4)).toBe("liter");
    expect(formatRecycledContentMeasurementUnit(5)).toBe("Unit");
  });

  it("normalizes legacy unit labels", () => {
    expect(formatRecycledContentMeasurementUnit("L")).toBe("liter");
    expect(formatRecycledContentMeasurementUnit("KG")).toBe("Kgs");
  });

  it("normalizes legacy cubic-meter labels", () => {
    expect(formatRecycledContentMeasurementUnit("m³")).toBe("M³");
    expect(formatRecycledContentMeasurementUnit("m3")).toBe("M³");
  });

  it("exposes recycled content copy used in vendor and admin panels", () => {
    expect(RECYCLED_CONTENT_PARAMETER_LABELS.totalRawMaterialUsed).toBe(
      "Total Quantity of Raw Materials Used"
    );
    expect(RECYCLED_CONTENT_INTRO_DESCRIPTION).toContain("last one year");
  });
});
