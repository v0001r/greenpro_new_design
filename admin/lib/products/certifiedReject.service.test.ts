import { describe, expect, it } from "vitest";
import {
  certifiedRejectProductSuccessMessage,
  certifiedRejectUrnSuccessMessage,
  isCertifiedRejectApiPathMessage,
  resolveCertifiedRejectErrorMessage,
} from "./certifiedReject.service";
import { isApiPathLikeMessage, sanitizeApiUserMessage } from "@/lib/formatApiError";

describe("certifiedReject.service messages", () => {
  it("builds user-friendly success messages", () => {
    expect(certifiedRejectProductSuccessMessage("GPP001")).toBe(
      "Product GPP001 rejected successfully."
    );
    expect(certifiedRejectProductSuccessMessage()).toBe("Product rejected successfully.");
    expect(certifiedRejectUrnSuccessMessage(3)).toBe("3 products rejected successfully.");
    expect(certifiedRejectUrnSuccessMessage(1)).toBe("1 product rejected successfully.");
  });

  it("detects API path-like backend messages", () => {
    expect(isCertifiedRejectApiPathMessage("/api/admin/products/certified-reject/product")).toBe(
      true
    );
    expect(isApiPathLikeMessage("Cannot PATCH /api/admin/products/certified-reject/product")).toBe(
      true
    );
  });

  it("sanitizes path-like API messages for toasts", () => {
    expect(
      sanitizeApiUserMessage("/api/admin/products/certified-reject/product", "Product rejected successfully.")
    ).toBe("Product rejected successfully.");
    expect(
      sanitizeApiUserMessage("Product rejected successfully.", "Fallback")
    ).toBe("Product rejected successfully.");
  });

  it("maps thrown path messages to friendly errors", () => {
    expect(
      resolveCertifiedRejectErrorMessage(new Error("/api/admin/products/certified-reject/product"))
    ).toBe("Failed to reject product. Please try again.");
  });
});
