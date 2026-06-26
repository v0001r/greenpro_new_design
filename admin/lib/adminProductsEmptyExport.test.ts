import { describe, expect, it } from "vitest";
import {
  ADMIN_PRODUCTS_EXPORT_HEADER_ROW,
  buildEmptyAdminProductsExportBlob,
  isAdminProductsExportNoDataMessage,
} from "./adminProductsEmptyExport";

describe("adminProductsEmptyExport", () => {
  it("builds a non-empty xlsx blob with header row only", async () => {
    const blob = buildEmptyAdminProductsExportBlob();
    expect(blob.size).toBeGreaterThan(100);
    expect(blob.type).toContain("spreadsheetml");
    const XLSX = await import("xlsx");
    const wb = XLSX.read(await blob.arrayBuffer(), { type: "array" });
    const sheet = wb.Sheets.Products;
    const rows = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1 });
    expect(rows[0]).toEqual(Array.from(ADMIN_PRODUCTS_EXPORT_HEADER_ROW));
    expect(rows.length).toBe(1);
  });

  it("detects common no-data export API messages", () => {
    expect(isAdminProductsExportNoDataMessage("No rows to export")).toBe(true);
    expect(isAdminProductsExportNoDataMessage("No data found for the selected filters")).toBe(true);
    expect(isAdminProductsExportNoDataMessage("Nothing to export")).toBe(true);
  });

  it("does not treat unrelated errors as empty export", () => {
    expect(isAdminProductsExportNoDataMessage("Unauthorized")).toBe(false);
    expect(isAdminProductsExportNoDataMessage("Export failed due to server error")).toBe(false);
  });
});
