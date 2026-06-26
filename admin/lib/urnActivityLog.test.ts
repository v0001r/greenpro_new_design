import { describe, expect, it } from "vitest";
import {
  extractActivityLogsPayload,
  extractQuickViewActivityFromResponse,
} from "./urnActivityLog";

describe("urnActivityLog", () => {
  it("extracts workflow rows from API envelope", () => {
    const rows = extractActivityLogsPayload({
      success: true,
      data: [{ activity: "Renewal fee generated", responsibility: "Admin" }],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.activity).toBe("Renewal fee generated");
  });

  it("reads quickView current activity from API envelope", () => {
    const row = extractQuickViewActivityFromResponse({
      success: true,
      data: [],
      quickView: {
        activity: "Vendor submitted renewal payment",
        next_activity: "Admin payment verification",
        responsibility: "Vendor",
        next_responsibility: "Admin",
      },
    });
    expect(row?.activity).toBe("Vendor submitted renewal payment");
  });
});
