import type { UrnTabReviewVisual } from "@/components/products/urn-details/urnDetailsTheme";
import type { RenewTabId } from "@/lib/renew/constants";
import { renewTabReviewKey } from "@/lib/renew/renewAdminTabKeys";
import { RENEW_URN_STATUS } from "@/lib/renew/urnStatus";
import type { TabReviewStatusCode } from "@/lib/urnTabReview";

function reviewStatusToVisual(status: TabReviewStatusCode): UrnTabReviewVisual {
  if (status === 1) return "approved";
  if (status === 2) return "rejected";
  if (status === 0) return "pending";
  return "neutral";
}

export function renewProcessTabReviewVisual(
  tabId: RenewTabId,
  urnStatus: number,
  tabsUnlocked: boolean,
  getReviewStatus: (tabKey: string) => TabReviewStatusCode
): UrnTabReviewVisual {
  if (tabId === "quick-view" || tabId === "discontinue" || tabId === "product-stewardship") {
    return "neutral";
  }

  if (tabId === "payment") {
    if (urnStatus >= RENEW_URN_STATUS.PAYMENT_APPROVED) return "approved";
    if (urnStatus === RENEW_URN_STATUS.PAYMENT_SUBMITTED) return "pending";
    return "neutral";
  }

  const reviewKey = renewTabReviewKey(tabId);
  if (!tabsUnlocked || !reviewKey) return "neutral";

  return reviewStatusToVisual(getReviewStatus(reviewKey));
}
