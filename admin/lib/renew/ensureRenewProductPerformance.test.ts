import { describe, expect, it } from "vitest";
import { formatRenewPaymentApproveError } from "./ensureRenewProductPerformance";

describe("formatRenewPaymentApproveError", () => {
  it("maps axios timeout message to a user-friendly approve hint", () => {
    expect(formatRenewPaymentApproveError("timeout of 15000ms exceeded")).toMatch(
      /taking longer than expected/i
    );
  });

  it("maps process_renew_manufacturing duplicate key to cycle-scoped backend hint", () => {
    expect(
      formatRenewPaymentApproveError(
        'E11000 duplicate key error collection: greenpro_db.process_renew_manufacturing index: uniq_process_renew_manufacturing_urn dup key: { urnNo: "URN-20260617114744" }'
      )
    ).toMatch(/renewal cycle 2/i);
  });

  it("maps process_renew_product_performance legacy urn+eoi index error", () => {
    expect(
      formatRenewPaymentApproveError(
        'E11000 duplicate key error collection: greenpro_db.process_renew_product_performance index: uniq_process_renew_pp_urn_eoi dup key: { urnNo: "URN-20260617114744", eoiNo: null }'
      )
    ).toMatch(/uniq_process_renew_pp_urn_eoi/i);
  });
});
