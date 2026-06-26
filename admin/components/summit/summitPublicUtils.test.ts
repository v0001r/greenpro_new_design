import { describe, expect, it } from "vitest";
import type { SummitPdfItem } from "@/lib/summit.types";
import { buildPdfDownloadRows, summitPdfDisplayLabel } from "./summitPublicUtils";

function pdf(id: string): SummitPdfItem {
  return { id, sortOrder: 0, title: id, fileUrl: `/${id}.pdf`, fileName: `${id}.pdf` };
}

describe("buildPdfDownloadRows", () => {
  it("pairs industrial and buildings into two rows when four PDFs are present", () => {
    const rows = buildPdfDownloadRows([pdf("i1"), pdf("i2")], [pdf("b1"), pdf("b2")]);
    expect(rows).toHaveLength(2);
    expect(rows[0].map((item) => item.id)).toEqual(["i1", "b1"]);
    expect(rows[1].map((item) => item.id)).toEqual(["i2", "b2"]);
    expect(rows[0][0].id).toBe("i1");
    expect(rows[0][1].id).toBe("b1");
    expect(rows[1][0].id).toBe("i2");
    expect(rows[1][1].id).toBe("b2");
  });

  it("keeps three PDFs on a single row", () => {
    const rows = buildPdfDownloadRows([pdf("i1"), pdf("i2")], [pdf("b1")]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveLength(3);
    expect(rows[0].map((item) => item.id)).toEqual(["i1", "i2", "b1"]);
  });

  it("uses the PDF title for the download button label", () => {
    expect(summitPdfDisplayLabel(pdf("Annual Report"))).toBe("Annual Report");
    expect(summitPdfDisplayLabel({ ...pdf("x"), title: "", fileName: "brochure.pdf" })).toBe("brochure.pdf");
  });
});
