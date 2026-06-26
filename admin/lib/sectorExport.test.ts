import { describe, expect, it } from "vitest";
import { buildSectorsExportCsv, formatDateDdMmYyyy } from "./sectorExport";

describe("formatDateDdMmYyyy", () => {
  it("formats a local Date as dd-mm-yyyy", () => {
    expect(formatDateDdMmYyyy(new Date(2026, 4, 22))).toBe("22-05-2026");
  });

  it("returns empty for invalid or missing input", () => {
    expect(formatDateDdMmYyyy("")).toBe("");
    expect(formatDateDdMmYyyy(undefined)).toBe("");
    expect(formatDateDdMmYyyy("not-a-date")).toBe("");
  });
});

describe("buildSectorsExportCsv", () => {
  it("outputs name, description, status with active/inactive", () => {
    const csv = buildSectorsExportCsv([
      { name: "Building", description: "IGBC", status: true },
      { name: "Other", description: "", status: false },
    ]);
    expect(csv).toContain("name,description,status");
    expect(csv).toContain("Building,IGBC,active");
    expect(csv).toContain("Other,,inactive");
  });

  it("outputs header row only when there are no rows", () => {
    expect(buildSectorsExportCsv([])).toBe("name,description,status");
  });

  it("escapes commas and quotes in cells", () => {
    const csv = buildSectorsExportCsv([
      { name: 'A, B "C"', description: "line\nbreak", status: true },
    ]);
    expect(csv).toMatch(/"A, B ""C"""/);
  });
});
