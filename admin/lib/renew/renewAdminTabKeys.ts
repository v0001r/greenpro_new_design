import type { RenewTabId } from "@/lib/renew/constants";

/** Maps renew process tab ids to uncertified `urn-tab-review` / process-comments keys. */
export const RENEW_TAB_REVIEW_KEY: Partial<Record<RenewTabId, string>> = {
  "product-performance": "product-performance",
  manufacturing: "manufacturing-process",
  "waste-management": "waste-management",
  innovation: "innovation",
};

export const RENEW_PROCESS_COMMENT_FIELD: Partial<Record<string, string>> = {
  "product-performance": "productPerformance",
  "manufacturing-process": "manfacturingProcess",
  "waste-management": "wasteManagement",
  innovation: "productInnovation",
};

export function renewTabReviewKey(tabId: RenewTabId): string | null {
  return RENEW_TAB_REVIEW_KEY[tabId] ?? null;
}

export function renewCommentFieldForTabKey(tabKey: string): string | null {
  return RENEW_PROCESS_COMMENT_FIELD[tabKey] ?? null;
}
