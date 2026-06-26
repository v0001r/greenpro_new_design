import { describe, expect, it } from "vitest";

import { parseProductDiscontinueListResponse } from "@/lib/renew/productDiscontinue";

describe("parseProductDiscontinueListResponse EOI ordering", () => {
  it("sorts by eoiSequence when provided", () => {
    const rows = parseProductDiscontinueListResponse({
      data: [
        { _id: "3", eoiNo: "EOI-3", eoiSequence: 3, productName: "C", productStatus: 2 },
        { _id: "1", eoiNo: "EOI-1", eoiSequence: 1, productName: "A", productStatus: 2 },
        { _id: "2", eoiNo: "EOI-2", eoiSequence: 2, productName: "B", productStatus: 2 },
      ],
    });
    expect(rows.map((r) => r.eoiNo)).toEqual(["EOI-1", "EOI-2", "EOI-3"]);
  });

  it("falls back to numeric EOI order when sequence is missing", () => {
    const rows = parseProductDiscontinueListResponse({
      data: [
        { _id: "10", eoiNo: "EOI-10", productName: "J", productStatus: 2 },
        { _id: "2", eoiNo: "EOI-2", productName: "B", productStatus: 2 },
        { _id: "1", eoiNo: "EOI-1", productName: "A", productStatus: 2 },
      ],
    });
    expect(rows.map((r) => r.eoiNo)).toEqual(["EOI-1", "EOI-2", "EOI-10"]);
  });
});
