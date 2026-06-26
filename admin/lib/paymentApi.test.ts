import { describe, expect, it } from "vitest";
import {
  parseAdminPaymentsListResponse,
  paymentHistoryFilterToApi,
  isPaymentHistoryFilterStatus,
} from "./paymentApi";

describe("paymentHistoryFilterToApi", () => {
  it("maps user-facing filter labels to backend paymentStatus codes", () => {
    expect(paymentHistoryFilterToApi("paid")).toBe(2);
    expect(paymentHistoryFilterToApi("pending")).toBe(1);
    expect(paymentHistoryFilterToApi("over_due")).toBe(0);
  });
});

describe("isPaymentHistoryFilterStatus", () => {
  it("accepts only the three filter values", () => {
    expect(isPaymentHistoryFilterStatus("paid")).toBe(true);
    expect(isPaymentHistoryFilterStatus("pending")).toBe(true);
    expect(isPaymentHistoryFilterStatus("over_due")).toBe(true);
    expect(isPaymentHistoryFilterStatus("generated")).toBe(false);
    expect(isPaymentHistoryFilterStatus("rejected")).toBe(false);
  });
});

describe("parseAdminPaymentsListResponse payment total", () => {
  it("uses quote + gst - tds when quote components exist", () => {
    const result = parseAdminPaymentsListResponse(
      {
        data: [
          {
            id: "p1",
            quoteAmount: 5000,
            quoteGstAmount: 400,
            quoteTdsAmount: 900,
            paymentTotal: 9999,
          },
        ],
      },
      1,
      10
    );
    expect(result.rows[0]?.paymentTotal).toBe(4500);
  });
});

