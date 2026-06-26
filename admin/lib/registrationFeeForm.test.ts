import { describe, expect, it } from "vitest";
import {
  buildRegistrationPaymentPayloadValues,
  computeAutoGstTdsFromQuote,
  computeRegistrationFormTotal,
  isAcceptedProposalFileName,
  isRegistrationFormValid,
  isValidMoneyInput,
  parseMoneyInput,
  validateRegistrationPaymentSubmit,
} from "./registrationFeeForm";

const mockFile = (name: string) => ({ name } as File);

describe("registrationFeeForm — money input", () => {
  it("parseMoneyInput trims and parses integers and decimals", () => {
    expect(parseMoneyInput("  100  ")).toBe(100);
    expect(parseMoneyInput("99.50")).toBe(99.5);
    expect(parseMoneyInput("")).toBe(0);
    expect(parseMoneyInput("abc")).toBe(0);
  });

  it("isValidMoneyInput accepts up to 2 decimal places only", () => {
    expect(isValidMoneyInput("0")).toBe(true);
    expect(isValidMoneyInput("100")).toBe(true);
    expect(isValidMoneyInput("100.5")).toBe(true);
    expect(isValidMoneyInput("100.99")).toBe(true);
    expect(isValidMoneyInput("")).toBe(false);
    expect(isValidMoneyInput("100.999")).toBe(false);
    expect(isValidMoneyInput("-1")).toBe(false);
    expect(isValidMoneyInput("10a")).toBe(false);
  });
});

describe("registrationFeeForm — total calculation", () => {
  it("computes total as quote + GST − TDS, floored at 0", () => {
    expect(computeRegistrationFormTotal("1000", "80", "180")).toBe(900);
    expect(computeRegistrationFormTotal("100", "200", "500")).toBe(0);
  });
});

describe("registrationFeeForm — auto GST/TDS", () => {
  it("returns zero GST/TDS when quote length is 2 or less", () => {
    expect(computeAutoGstTdsFromQuote("10")).toEqual({ gst: "0", tds: "0" });
    expect(computeAutoGstTdsFromQuote("")).toEqual({ gst: "0", tds: "0" });
  });

  it("applies 8% GST and 18% TDS when quote length > 2", () => {
    expect(computeAutoGstTdsFromQuote("1000")).toEqual({ gst: "80", tds: "180" });
    expect(computeAutoGstTdsFromQuote("100")).toEqual({ gst: "8", tds: "18" });
  });

  it("formats non-integer tax amounts to 2 decimals", () => {
    const { gst, tds } = computeAutoGstTdsFromQuote("123");
    expect(gst).toBe("9.84");
    expect(tds).toBe("22.14");
  });
});

describe("registrationFeeForm — proposal file", () => {
  it("accepts allowed extensions", () => {
    expect(isAcceptedProposalFileName("proposal.pdf")).toBe(true);
    expect(isAcceptedProposalFileName("budget.xlsx")).toBe(true);
    expect(isAcceptedProposalFileName("budget.xls")).toBe(true);
  });

  it("rejects disallowed extensions", () => {
    expect(isAcceptedProposalFileName("scan.PNG")).toBe(false);
    expect(isAcceptedProposalFileName("GreenCo_SMTP_Issue.docx")).toBe(false);
    expect(isAcceptedProposalFileName("notes.txt")).toBe(false);
    expect(isAcceptedProposalFileName("archive.zip")).toBe(false);
  });
});

describe("registrationFeeForm — form validity", () => {
  const validFields = {
    proposalFile: mockFile("proposal.pdf"),
    quoteAmount: "1000",
    gstAmount: "80",
    tdsAmount: "180",
  };

  it("is valid when proposal, amounts, and positive total", () => {
    expect(isRegistrationFormValid(validFields)).toBe(true);
  });

  it("is invalid without proposal file", () => {
    expect(isRegistrationFormValid({ ...validFields, proposalFile: null })).toBe(false);
  });

  it("is invalid when quote is zero or malformed", () => {
    expect(isRegistrationFormValid({ ...validFields, quoteAmount: "0" })).toBe(false);
    expect(isRegistrationFormValid({ ...validFields, quoteAmount: "abc" })).toBe(false);
  });

  it("is invalid when total is zero or negative", () => {
    expect(
      isRegistrationFormValid({
        ...validFields,
        quoteAmount: "10",
        gstAmount: "0",
        tdsAmount: "100",
      })
    ).toBe(false);
  });
});

describe("registrationFeeForm — submit validation", () => {
  const validFields = {
    proposalFile: mockFile("proposal.pdf"),
    quoteAmount: "5000",
    gstAmount: "400",
    tdsAmount: "900",
  };
  const ctx = { urn: "URN-20260519195822", vendorId: "vendor-1" };

  it("returns null when all checks pass", () => {
    expect(validateRegistrationPaymentSubmit(validFields, ctx)).toBeNull();
  });

  it("requires URN and vendor id", () => {
    expect(validateRegistrationPaymentSubmit(validFields, { ...ctx, urn: "" })).toMatch(/URN/i);
    expect(validateRegistrationPaymentSubmit(validFields, { ...ctx, vendorId: "" })).toMatch(
      /vendor/i
    );
  });

  it("requires proposal file", () => {
    expect(
      validateRegistrationPaymentSubmit({ ...validFields, proposalFile: null }, ctx)
    ).toMatch(/proposal/i);
  });

  it("validates quoted amount", () => {
    expect(
      validateRegistrationPaymentSubmit({ ...validFields, quoteAmount: "0" }, ctx)
    ).toMatch(/quoted amount/i);
  });
});

describe("registrationFeeForm — API payload", () => {
  it("builds numeric payload for multipart submit", () => {
    const fields = {
      proposalFile: mockFile("p.pdf"),
      quoteAmount: "1000",
      gstAmount: "80",
      tdsAmount: "180",
    };
    expect(
      buildRegistrationPaymentPayloadValues(fields, {
        urn: "URN-X",
        vendorId: "V1",
      })
    ).toEqual({
      urnNo: "URN-X",
      vendorId: "V1",
      quoteAmount: 1000,
      quoteGstAmount: 80,
      quoteTdsAmount: 180,
      quoteTotal: 900,
    });
  });
});
