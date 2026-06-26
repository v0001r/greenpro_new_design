/** Registration fee form — money parsing, totals, validation (admin URN payment tab). */

import {
  isStandardDocumentFileName,
  STANDARD_DOCUMENT_ACCEPT_STRING,
} from "./standardDocumentUpload";

export const REGISTRATION_PROPOSAL_ACCEPT = STANDARD_DOCUMENT_ACCEPT_STRING;

export function parseMoneyInput(v: string): number {
  const n = Number((v || "").trim());
  return Number.isFinite(n) ? n : 0;
}

export function isValidMoneyInput(v: string): boolean {
  const value = (v || "").trim();
  if (!value) return false;
  return /^\d+(\.\d{1,2})?$/.test(value);
}

export function computeRegistrationFormTotal(
  quoteAmount: string,
  gstAmount: string,
  tdsAmount: string
): number {
  return Math.max(
    0,
    parseMoneyInput(quoteAmount) + parseMoneyInput(gstAmount) - parseMoneyInput(tdsAmount)
  );
}

/** Mirrors auto-fill when quoted amount changes (GST 8%, TDS 18% after quote length > 2). */
export function computeAutoGstTdsFromQuote(quoteRaw: string): { gst: string; tds: string } {
  const q = quoteRaw.trim();
  if (q.length <= 2) return { gst: "0", tds: "0" };
  const qNum = Number(q);
  if (!Number.isFinite(qNum)) return { gst: "0", tds: "0" };
  const gst = qNum * 0.08;
  const tds = qNum * 0.18;
  return {
    gst: Number.isInteger(gst) ? String(gst) : gst.toFixed(2),
    tds: Number.isInteger(tds) ? String(tds) : tds.toFixed(2),
  };
}

export function isAcceptedProposalFileName(fileName: string): boolean {
  return isStandardDocumentFileName(fileName);
}

export type RegistrationFormFields = {
  proposalFile: File | null;
  quoteAmount: string;
  gstAmount: string;
  tdsAmount: string;
};

export function isRegistrationFormValid(fields: RegistrationFormFields): boolean {
  const total = computeRegistrationFormTotal(
    fields.quoteAmount,
    fields.gstAmount,
    fields.tdsAmount
  );
  return (
    !!fields.proposalFile &&
    isValidMoneyInput(fields.quoteAmount) &&
    parseMoneyInput(fields.quoteAmount) > 0 &&
    isValidMoneyInput(fields.gstAmount) &&
    parseMoneyInput(fields.gstAmount) >= 0 &&
    isValidMoneyInput(fields.tdsAmount) &&
    parseMoneyInput(fields.tdsAmount) >= 0 &&
    total > 0
  );
}

export type RegistrationSubmitContext = {
  urn?: string;
  vendorId?: string;
};

/** Returns user-facing error message, or null if valid. */
export function validateRegistrationPaymentSubmit(
  fields: RegistrationFormFields,
  ctx: RegistrationSubmitContext
): string | null {
  if (!ctx.urn?.trim()) return "Missing URN in the URL.";
  if (!ctx.vendorId?.trim()) {
    return "Missing vendor/manufacturer id for registration payment.";
  }
  if (!fields.proposalFile) {
    return "Upload proposal file before submitting registration payment.";
  }
  if (!isValidMoneyInput(fields.quoteAmount) || parseMoneyInput(fields.quoteAmount) <= 0) {
    return "Registration quoted amount must be a valid number greater than 0.";
  }
  if (!isValidMoneyInput(fields.gstAmount)) {
    return "Registration GST amount must be a valid number.";
  }
  if (parseMoneyInput(fields.gstAmount) < 0) {
    return "Registration GST amount cannot be negative.";
  }
  if (!isValidMoneyInput(fields.tdsAmount)) {
    return "Registration TDS amount must be a valid number.";
  }
  if (parseMoneyInput(fields.tdsAmount) < 0) {
    return "Registration TDS amount cannot be negative.";
  }
  if (computeRegistrationFormTotal(fields.quoteAmount, fields.gstAmount, fields.tdsAmount) <= 0) {
    return "Registration total amount must be greater than 0.";
  }
  return null;
}

export type RegistrationPaymentPayloadValues = {
  urnNo: string;
  vendorId: string;
  quoteAmount: number;
  quoteGstAmount: number;
  quoteTdsAmount: number;
  quoteTotal: number;
};

export function buildRegistrationPaymentPayloadValues(
  fields: RegistrationFormFields,
  ctx: { urn: string; vendorId: string }
): RegistrationPaymentPayloadValues {
  return {
    urnNo: ctx.urn,
    vendorId: ctx.vendorId,
    quoteAmount: parseMoneyInput(fields.quoteAmount),
    quoteGstAmount: parseMoneyInput(fields.gstAmount),
    quoteTdsAmount: parseMoneyInput(fields.tdsAmount),
    quoteTotal: computeRegistrationFormTotal(
      fields.quoteAmount,
      fields.gstAmount,
      fields.tdsAmount
    ),
  };
}
