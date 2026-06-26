import { describe, expect, it } from "vitest";
import { isStandardDocumentFileAllowed, isStandardDocumentFileName } from "./standardDocumentUpload";

const file = (name: string, type = "application/octet-stream") =>
  new File(["x"], name, { type });

describe("standardDocumentUpload", () => {
  it("accepts PDF and Excel formats", () => {
    expect(isStandardDocumentFileAllowed(file("proposal.pdf"))).toBe(true);
    expect(isStandardDocumentFileAllowed(file("sheet.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))).toBe(true);
    expect(isStandardDocumentFileName("budget.xls")).toBe(true);
  });

  it("rejects images, Word, archives, and executables", () => {
    expect(isStandardDocumentFileAllowed(file("photo.JPG", "image/jpeg"))).toBe(false);
    expect(isStandardDocumentFileName("GreenCo_SMTP_Issue.docx")).toBe(false);
    expect(isStandardDocumentFileAllowed(file("archive.zip", "application/zip"))).toBe(false);
    expect(isStandardDocumentFileAllowed(file("run.exe"))).toBe(false);
  });
});
