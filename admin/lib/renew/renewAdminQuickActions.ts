import { getPaymentStatusLabel } from "@/lib/renew/payments";
import { RENEW_URN_STATUS } from "@/lib/renew/urnStatus";

export type RenewAdminQuickActionMode =
  | "generate-payment"
  | "review-payment"
  | "open-payment"
  | "admin-review"
  | "completed"
  | "info";

export type RenewAdminQuickActionContext = {
  stageLabel: string;
  statusLabel: string;
  message: string;
  mode: RenewAdminQuickActionMode;
  primaryButtonLabel?: string;
};

export function resolveRenewAdminQuickActionContext(
  urnStatus: number,
  options: { hasRenewPayment: boolean; paymentStatus?: number }
): RenewAdminQuickActionContext {
  const { hasRenewPayment, paymentStatus = -1 } = options;
  const s = Number(urnStatus);

  if (s === RENEW_URN_STATUS.PAYMENT_PENDING) {
    if (!hasRenewPayment) {
      return {
        stageLabel: "Generate renewal fee",
        statusLabel: "Generate Renewal Fee",
        message:
          "No renewal payment is on file yet. Open the Payment tab, enter quoted/GST/TDS amounts, and submit the renewal fee for the vendor.",
        mode: "generate-payment",
        primaryButtonLabel: "Open payment form",
      };
    }
    if (paymentStatus === 1) {
      return {
        stageLabel: "Payment verification",
        statusLabel: "Renewal Payment Submitted",
        message:
          "The vendor submitted renewal payment proof. Review and approve or reject it on the Payment tab.",
        mode: "review-payment",
        primaryButtonLabel: "Review payment proof",
      };
    }
    return {
      stageLabel: "Renewal fee generated",
      statusLabel: "Renewal Payment Pending",
      message:
        "Renewal fee is on file. The vendor can review and pay; monitor status below or open the Payment tab for details.",
      mode: "open-payment",
      primaryButtonLabel: "Open Payment tab",
    };
  }

  if (s === RENEW_URN_STATUS.PAYMENT_SUBMITTED) {
    return {
      stageLabel: "Payment verification",
      statusLabel: "Renewal Payment Submitted",
      message: "Vendor submitted payment proof. Approve payment on the Payment tab to unlock process sections.",
      mode: "review-payment",
      primaryButtonLabel: "Review payment proof",
    };
  }

  if (s === RENEW_URN_STATUS.PAYMENT_APPROVED) {
    return {
      stageLabel: "Forms submission",
      statusLabel: "Renewal Payment Approved",
      message:
        "Payment is approved. Process tabs unlock once the vendor submits renewal forms (URN status 15).",
      mode: "info",
      primaryButtonLabel: "Open Payment tab",
    };
  }

  if (s === RENEW_URN_STATUS.CHECK_PROCESS_FORMS) {
    return {
      stageLabel: "Admin review",
      statusLabel: "Check Process Forms",
      message: "Approve or reject each process section, then use the actions below.",
      mode: "admin-review",
    };
  }

  if (s === RENEW_URN_STATUS.VENDOR_RESPONSE_PENDING) {
    return {
      stageLabel: "Vendor response pending",
      statusLabel: "Vendor Response Pending",
      message:
        "Submission was resent to the vendor. They can update process forms while you monitor status below.",
      mode: "admin-review",
    };
  }

  if (s === RENEW_URN_STATUS.FINAL_VERIFICATION_PENDING) {
    return {
      stageLabel: "Final verification pending",
      statusLabel: "Final Verification Pending",
      message:
        "Final verification is in progress. Review status below; use Submit for Final Review when all sections are approved.",
      mode: "admin-review",
    };
  }

  if (s === RENEW_URN_STATUS.VERIFICATION_COMPLETED) {
    return {
      stageLabel: "Renewal completed",
      statusLabel: "Verification Completed",
      message: "This renewal cycle is complete. Workflow actions are disabled; you can still review tabs and documents.",
      mode: "completed",
    };
  }

  return {
    stageLabel: "Renewal workflow",
    statusLabel: hasRenewPayment ? getPaymentStatusLabel(paymentStatus) : "Unknown",
    message: "Monitor renewal status below. Workflow actions unlock as the renewal advances.",
    mode: "info",
  };
}

/** First workflow milestone label — before admin creates the renewal fee row. */
export function renewWorkflowFirstStepLabel(hasRenewPayment: boolean): string {
  return hasRenewPayment ? "Renewal Fee Generated" : "Generate Renewal Fee";
}
