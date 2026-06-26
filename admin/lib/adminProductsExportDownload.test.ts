import { describe, expect, it } from "vitest";
import { resolveJsonExportPayload } from "./adminProductsExportDownload";

describe("resolveJsonExportPayload", () => {
  it("returns file payload for spreadsheet blobs", async () => {
    const blob = new Blob(["PK\x03\x04"], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const result = await resolveJsonExportPayload(blob);
    expect(result).toEqual({ kind: "file", blob });
  });

  it("returns fileUrl when API responds with JSON", async () => {
    const blob = new Blob(
      [
        JSON.stringify({
          success: true,
          data: {
            fileUrl: "/uploads/products_export.xlsx",
            fileName: "products_export.xlsx",
          },
        }),
      ],
      { type: "application/json" }
    );
    const result = await resolveJsonExportPayload(blob);
    expect(result.kind).toBe("url");
    if (result.kind === "url") {
      expect(result.fileName).toBe("products_export.xlsx");
      expect(result.url).toContain("products_export.xlsx");
    }
  });

  it("returns error message for failed JSON export", async () => {
    const blob = new Blob(
      [JSON.stringify({ success: false, message: "No rows to export" })],
      { type: "application/json" }
    );
    const result = await resolveJsonExportPayload(blob);
    expect(result).toEqual({ kind: "error", message: "No rows to export" });
  });
});
