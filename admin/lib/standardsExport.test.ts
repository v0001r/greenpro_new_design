import { describe, expect, it } from "vitest";
import { buildStandardsExportCsv } from "./standardsExport";

describe("buildStandardsExportCsv", () => {
  it("exports only standard name, description, standard type, and status", () => {
    const csv = buildStandardsExportCsv([
      {
        name: "ISO 14001",
        description: "Environmental management",
        resourceStandardType: "Environmental",
        status: true,
      },
      {
        name: "Legacy std",
        description: "",
        resourceStandardType: "Energy",
        status: false,
      },
    ]);
    const lines = csv.split(/\r?\n/);
    expect(lines[0]).toBe("Standard name,Description,Standard type,Status");
    expect(lines[1]).toBe("ISO 14001,Environmental management,Environmental,Active");
    expect(lines[2]).toBe("Legacy std,,Energy,Inactive");
    expect(lines).toHaveLength(3);
  });
});
