import { describe, expect, it } from "vitest";
import { sanitizeZipSegment } from "./downloadUrnDocumentsZip";

describe("downloadDocumentVersionHistoryZip helpers", () => {
  it("sanitizes zip path segments", () => {
    expect(sanitizeZipSegment("Payment/Proposal.pdf")).toBe("Payment_Proposal.pdf");
  });
});
