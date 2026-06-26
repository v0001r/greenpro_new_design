import { describe, expect, it } from "vitest";
import { normalizeStoredProductImagePath } from "@/lib/storedMediaPath";
import {
  getCertifiedProductImageFormatError,
} from "@/lib/certifiedProductImageValidation";
import {
  applyCertifiedProductEditToManufacturers,
} from "@/lib/certifiedProductListPatch";
import { readCertifiedProductImageFromPatchResponse } from "@/lib/certifiedProductWorkflow";

describe("normalizeStoredProductImagePath", () => {
  it("rejects placeholder and extension-less junk values", () => {
    expect(normalizeStoredProductImagePath("string")).toBe("");
    expect(normalizeStoredProductImagePath("/uploads/string")).toBe("");
    expect(normalizeStoredProductImagePath("null")).toBe("");
  });

  it("keeps valid upload paths and URLs", () => {
    expect(normalizeStoredProductImagePath("/uploads/products/photo.jpg")).toBe(
      "/uploads/products/photo.jpg"
    );
    expect(normalizeStoredProductImagePath("https://cdn.example.com/a.png")).toBe(
      "https://cdn.example.com/a.png"
    );
  });
});

describe("getCertifiedProductImageFormatError", () => {
  it("allows jpg, jpeg, and png", () => {
    expect(
      getCertifiedProductImageFormatError(
        new File(["x"], "photo.jpg", { type: "image/jpeg" })
      )
    ).toBeUndefined();
    expect(
      getCertifiedProductImageFormatError(
        new File(["x"], "photo.jpeg", { type: "image/jpeg" })
      )
    ).toBeUndefined();
    expect(
      getCertifiedProductImageFormatError(
        new File(["x"], "photo.png", { type: "image/png" })
      )
    ).toBeUndefined();
  });

  it("rejects other formats", () => {
    expect(
      getCertifiedProductImageFormatError(
        new File(["x"], "photo.webp", { type: "image/webp" })
      )
    ).toBe("Only JPG, JPEG, or PNG images are allowed.");
    expect(
      getCertifiedProductImageFormatError(
        new File(["x"], "doc.pdf", { type: "application/pdf" })
      )
    ).toBe("Only JPG, JPEG, or PNG images are allowed.");
  });
});

describe("applyCertifiedProductEditToManufacturers", () => {
  const manufacturers = [
    {
      id: "m1",
      name: "Acme",
      totalUrns: 1,
      totalEois: 1,
      urns: [
        {
          urn: "URN-1",
          status: "Certified" as const,
          createdDate: "2026-01-01",
          createdDateIso: "2026-01-01T00:00:00.000Z",
          totalEoi: 1,
          eois: [
            {
              id: "507f1f77bcf86cd799439011",
              productMongoId: "507f1f77bcf86cd799439011",
              productApiId: "507f1f77bcf86cd799439011",
              eoiNumber: "EOI-1",
              clientName: "-",
              productName: "Old name",
              productDetails: "Old details",
              category: "Cat",
              date: "-",
              status: "Certified" as const,
              categoryMongoId: "",
              sectorId: "",
              sector: "-",
              productImage: "/uploads/old.jpg",
              validTill: "2026-12-31",
            },
          ],
        },
      ],
    },
  ];

  it("updates matching EOI fields in place", () => {
    const next = applyCertifiedProductEditToManufacturers(manufacturers, {
      productMongoId: "507f1f77bcf86cd799439011",
      urnNo: "URN-1",
      productName: "New name",
      productDetails: "New details",
      validTill: "2027-06-30",
      clearProductImage: true,
    });
    const eoi = next[0]?.urns[0]?.eois[0];
    expect(eoi?.productName).toBe("New name");
    expect(eoi?.productDetails).toBe("New details");
    expect(eoi?.validTill).toBe("2027-06-30");
    expect(eoi?.productImage).toBe("");
  });
});

describe("readCertifiedProductImageFromPatchResponse", () => {
  it("reads nested product image fields", () => {
    expect(
      readCertifiedProductImageFromPatchResponse({
        success: true,
        data: { productImage: "/uploads/new.jpg" },
      })
    ).toBe("/uploads/new.jpg");
  });
});
