import { describe, expect, it } from "vitest";
import {
  buildCertifiableProductOptions,
  buildUrnProductLookup,
  formatCertifiedProductsDisplay,
  formatProductStatusLabel,
  hasValidCertifiedProductIds,
  parseCertifiedProductIds,
  resolveEffectiveProductStatus,
  stringifyCertifiedProductIds,
} from "./certificationPaymentProducts";

describe("certificationPaymentProducts", () => {
  const items = [
    {
      product_details: {
        productId: 42,
        eoiNo: "EOI-01",
        productName: "test plkk",
        productStatus: 1,
      },
    },
    {
      product_details: {
        productId: 57,
        eoiNo: "EOI-02",
        productName: "Other",
        productStatus: 2,
      },
    },
    {
      product_details: {
        productId: 99,
        eoiNo: "EOI-03",
        productName: "Pending",
        productStatus: 0,
      },
    },
  ];

  it("parseCertifiedProductIds reads JSON array", () => {
    expect(parseCertifiedProductIds("[42]")).toEqual([42]);
    expect(parseCertifiedProductIds("[42,57]")).toEqual([42, 57]);
    expect(parseCertifiedProductIds("")).toEqual([]);
  });

  it("parseCertifiedProductIds rejects free text", () => {
    expect(parseCertifiedProductIds("test plkk")).toEqual([]);
  });

  it("stringifyCertifiedProductIds produces compact JSON", () => {
    expect(stringifyCertifiedProductIds([57, 42, 42])).toBe("[42,57]");
  });

  it("resolveEffectiveProductStatus maps pending+urn>=4 to submitted", () => {
    expect(resolveEffectiveProductStatus(0, 3)).toBe(0);
    expect(resolveEffectiveProductStatus(0, 4)).toBe(1);
    expect(formatProductStatusLabel(0, 4)).toBe("Submitted");
    expect(formatProductStatusLabel(2)).toBe("Certified");
  });

  it("buildCertifiableProductOptions includes pending and submitted, not certified/rejected", () => {
    const options = buildCertifiableProductOptions(items);
    expect(options.map((o) => o.productId)).toEqual([42, 57]);
  });

  it("buildCertifiableProductOptions supports string status values", () => {
    const options = buildCertifiableProductOptions([
      {
        product_details: {
          productId: 77,
          eoiNo: "EOI-77",
          productName: "String Submitted",
          productStatus: "submitted",
        },
      },
      {
        product_details: {
          productId: 88,
          eoiNo: "EOI-88",
          productName: "String Approved",
          status: "approved",
        },
      },
    ] as Array<{ product_details?: Record<string, unknown> | null }>);
    expect(options.map((o) => o.productId)).toEqual([77, 88]);
  });

  it("formatCertifiedProductsDisplay maps ids to labels", () => {
    const fullLookup = buildUrnProductLookup(items);
    const display = formatCertifiedProductsDisplay("[42]", fullLookup);
    expect(display.invalid).toBe(false);
    expect(display.lines[0]).toContain("test plkk");
    expect(display.lines[0]).not.toContain("EOI-01");
  });

  it("formatCertifiedProductsDisplay flags legacy text", () => {
    const display = formatCertifiedProductsDisplay("test plkk", buildUrnProductLookup(items));
    expect(display.invalid).toBe(true);
    expect(display.warning).toBeTruthy();
  });

  it("hasValidCertifiedProductIds", () => {
    expect(hasValidCertifiedProductIds("[42]")).toBe(true);
    expect(hasValidCertifiedProductIds("test plkk")).toBe(false);
  });
});
