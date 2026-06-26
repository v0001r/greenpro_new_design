import { describe, expect, it } from "vitest";
import {
  STANDARD_PDF_MAX_BYTES,
  STANDARD_PDF_USER_MESSAGE,
  validateStandardPdfFile,
} from "./standardPdfValidation";

function pdfFile(size: number, name = "doc.pdf"): File {
  const blob = new Blob([new Uint8Array(size)], { type: "application/pdf" });
  return new File([blob], name, { type: "application/pdf" });
}

describe("validateStandardPdfFile", () => {
  it("rejects files larger than 5 MiB", () => {
    const f = pdfFile(STANDARD_PDF_MAX_BYTES + 1);
    expect(validateStandardPdfFile(f)).toMatch(/5MB/i);
  });

  it("accepts PDF at exactly the max size", () => {
    const f = pdfFile(STANDARD_PDF_MAX_BYTES);
    expect(validateStandardPdfFile(f)).toBe("");
  });

  it("rejects empty PDF blob", () => {
    const f = pdfFile(0);
    expect(validateStandardPdfFile(f)).toBeTruthy();
  });

  it("rejects Excel spreadsheets", () => {
    const sheet = new File([new Uint8Array(128)], "data.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    expect(validateStandardPdfFile(sheet)).toBe(STANDARD_PDF_USER_MESSAGE);
  });

  it("rejects unsupported file types", () => {
    const image = new File([new Uint8Array(128)], "photo.png", { type: "image/png" });
    const doc = new File([new Uint8Array(128)], "notes.docx", {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    expect(validateStandardPdfFile(image)).toBe(STANDARD_PDF_USER_MESSAGE);
    expect(validateStandardPdfFile(doc)).toBe(STANDARD_PDF_USER_MESSAGE);
  });
});
