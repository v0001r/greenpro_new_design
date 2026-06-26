import { describe, expect, it } from "vitest";
import {
  countAdminProductsListExportRows,
  shouldDownloadAdminProductsHeadersOnly,
} from "./adminProductsListExport";

describe("adminProductsListExport", () => {
  it("counts EOI rows in the filtered hierarchy", () => {
    expect(
      countAdminProductsListExportRows([
        {
          urns: [
            { eois: [{}, {}] },
            { eois: [{}] },
          ],
        },
      ] as never)
    ).toBe(3);
  });

  it("requires headers-only export when filters leave no visible rows", () => {
    expect(shouldDownloadAdminProductsHeadersOnly([], 25)).toBe(true);
    expect(
      shouldDownloadAdminProductsHeadersOnly(
        [{ urns: [{ eois: [] }] }] as never,
        10
      )
    ).toBe(true);
    expect(
      shouldDownloadAdminProductsHeadersOnly(
        [{ urns: [{ eois: [{}] }] }] as never,
        1
      )
    ).toBe(false);
  });
});
