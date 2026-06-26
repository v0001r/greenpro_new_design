import { describe, expect, it } from "vitest";
import {
  filterPaymentsByUrn,
  mergePaymentsIntoDetailItems,
  parsePaymentsPayload,
} from "./urnPayments";

describe("urnPayments", () => {
  it("filters payments by urn", () => {
    const rows = parsePaymentsPayload({
      data: [
        { urnNo: "URN-A", paymentType: "registration", quoteTotal: 100 },
        { urnNo: "URN-B", paymentType: "registration", quoteTotal: 200 },
      ],
    });
    expect(filterPaymentsByUrn(rows, "URN-A")).toHaveLength(1);
    expect(filterPaymentsByUrn(rows, "URN-A")[0]?.quoteTotal).toBe(100);
  });

  it("merges payments into detail items without duplicates", () => {
    const merged = mergePaymentsIntoDetailItems(
      [{ product_details: { eoiNo: "E1" }, payments: [{ paymentId: "1", paymentType: "registration" }] }],
      [{ paymentId: "1", paymentType: "registration" }, { paymentId: "2", paymentType: "certification" }]
    );
    expect(merged[0]?.payments).toHaveLength(2);
  });
});
