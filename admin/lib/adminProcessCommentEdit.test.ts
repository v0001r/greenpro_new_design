import { describe, expect, it } from "vitest";
import {
  URN_CERTIFICATION_PAYMENT_VERIFICATION_STATUS,
  canEditUncertifiedAdminProcessComments,
  hasVendorSubmittedCertificationPaymentForReview,
} from "@/lib/adminProcessCommentEdit";

describe("adminProcessCommentEdit", () => {
  describe("hasVendorSubmittedCertificationPaymentForReview", () => {
    it("is true when urn reached certification payment verification", () => {
      expect(
        hasVendorSubmittedCertificationPaymentForReview({
          urnStatus: URN_CERTIFICATION_PAYMENT_VERIFICATION_STATUS,
          certificationPaymentStatus: null,
          certificationPaymentHasProof: false,
        })
      ).toBe(true);
    });

    it("is true when certification payment is verification pending", () => {
      expect(
        hasVendorSubmittedCertificationPaymentForReview({
          urnStatus: 7,
          certificationPaymentStatus: 1,
          certificationPaymentHasProof: false,
        })
      ).toBe(true);
    });

    it("is true when certification payment proof exists before status bump", () => {
      expect(
        hasVendorSubmittedCertificationPaymentForReview({
          urnStatus: 7,
          certificationPaymentStatus: 0,
          certificationPaymentHasProof: true,
        })
      ).toBe(true);
    });

    it("is false during admin review before vendor certification payment", () => {
      expect(
        hasVendorSubmittedCertificationPaymentForReview({
          urnStatus: 4,
          certificationPaymentStatus: null,
          certificationPaymentHasProof: false,
        })
      ).toBe(false);
    });
  });

  describe("canEditUncertifiedAdminProcessComments", () => {
    it("allows edits during admin review", () => {
      expect(
        canEditUncertifiedAdminProcessComments({
          readOnly: false,
          urnStatus: 6,
          certificationPaymentStatus: null,
          certificationPaymentHasProof: false,
        })
      ).toBe(true);
    });

    it("blocks edits after vendor submits certification payment for review", () => {
      expect(
        canEditUncertifiedAdminProcessComments({
          readOnly: false,
          urnStatus: 8,
          certificationPaymentStatus: 1,
          certificationPaymentHasProof: true,
        })
      ).toBe(false);
    });

    it("blocks edits on certified read-only view", () => {
      expect(
        canEditUncertifiedAdminProcessComments({
          readOnly: true,
          urnStatus: 4,
          certificationPaymentStatus: null,
          certificationPaymentHasProof: false,
        })
      ).toBe(false);
    });
  });
});
