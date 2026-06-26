import { describe, expect, it } from "vitest";
import { resolveRenewAdminQuickActionContext } from "@/lib/renew/renewAdminQuickActions";
import { RENEW_URN_STATUS } from "@/lib/renew/urnStatus";
import { getRenewWorkflowStepsByUrnStatus } from "@/lib/renew/renewWorkflowSteps";

describe("resolveRenewAdminQuickActionContext", () => {
  it("status 12 without payment shows generate renewal fee", () => {
    const ctx = resolveRenewAdminQuickActionContext(RENEW_URN_STATUS.PAYMENT_PENDING, {
      hasRenewPayment: false,
    });
    expect(ctx.stageLabel).toBe("Generate renewal fee");
    expect(ctx.statusLabel).toBe("Generate Renewal Fee");
    expect(ctx.mode).toBe("generate-payment");
    expect(ctx.primaryButtonLabel).toBe("Open payment form");
  });

  it("status 12 with payment generated waits for vendor", () => {
    const ctx = resolveRenewAdminQuickActionContext(RENEW_URN_STATUS.PAYMENT_PENDING, {
      hasRenewPayment: true,
      paymentStatus: 0,
    });
    expect(ctx.statusLabel).toBe("Renewal Payment Pending");
    expect(ctx.mode).toBe("open-payment");
  });
});

describe("getRenewWorkflowStepsByUrnStatus", () => {
  it("uses Generate Renewal Fee before payment row exists", () => {
    const steps = getRenewWorkflowStepsByUrnStatus(RENEW_URN_STATUS.PAYMENT_PENDING, {
      hasRenewPayment: false,
    });
    expect(steps[0].label).toBe("Generate Renewal Fee");
    expect(steps[0].status).toBe("current");
  });
});
