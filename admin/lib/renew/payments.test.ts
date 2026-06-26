import { describe, expect, it } from "vitest";
import { pickRenewPaymentFromPayments, readRenewQuickViewFeeAmount, resolveRenewPaymentCycleId } from "./payments";

describe("pickRenewPaymentFromPayments", () => {
  const cycle1 = "aaaaaaaaaaaaaaaaaaaaaaaa";
  const cycle2 = "bbbbbbbbbbbbbbbbbbbbbbbb";

  it("returns payment only for matching renewalCycleId", () => {
    const row = pickRenewPaymentFromPayments(
      [
        {
          paymentType: "renew",
          renewalCycleId: cycle1,
          paymentStatus: 2,
          quoteTotal: 4500,
        },
        {
          paymentType: "renew",
          renewalCycleId: cycle2,
          paymentStatus: 0,
          quoteTotal: 5000,
        },
      ],
      cycle2
    );
    expect(row?.quoteTotal).toBe(5000);
    expect(row?.paymentStatus).toBe(0);
  });

  it("returns null when only legacy payment has no renewalCycleId", () => {
    const row = pickRenewPaymentFromPayments(
      [{ paymentType: "renew", paymentStatus: 2, quoteTotal: 4500 }],
      cycle2
    );
    expect(row).toBeNull();
  });

  it("matches renewalCycleId when payment stores nested id object", () => {
    const row = pickRenewPaymentFromPayments(
      [
        {
          paymentType: "renew",
          renewalCycleId: { _id: cycle2 },
          paymentStatus: 0,
          quoteTotal: 5000,
        },
      ],
      cycle2
    );
    expect(row?.quoteTotal).toBe(5000);
  });
});

describe("readRenewQuickViewFeeAmount", () => {
  it("returns 0 when no renew payment exists", () => {
    expect(readRenewQuickViewFeeAmount(null, null, null)).toBe(0);
  });

  it("reads fee from quick-view payments", () => {
    const amount = readRenewQuickViewFeeAmount(null, {
      payments: [{ paymentType: "renew", quoteTotal: 2500 }],
    });
    expect(amount).toBe(2500);
  });
});

describe("resolveRenewPaymentCycleId", () => {
  const cycle = "cccccccccccccccccccccccc";

  it("prefers context cycle id", () => {
    expect(
      resolveRenewPaymentCycleId(cycle, { paymentType: "renew", renewalCycleId: "other" })
    ).toBe(cycle);
  });

  it("falls back to payment row renewalCycleId", () => {
    expect(resolveRenewPaymentCycleId(null, { paymentType: "renew", renewalCycleId: cycle })).toBe(
      cycle
    );
  });
});
