import { RENEW_URN_STATUS } from '@/lib/renew/urnStatus';
import { renewTabReviewKey } from '@/lib/renew/renewTabReviewKeys';
import type { RenewTabId } from '@/lib/renew/constants';
import {
  canVendorShowResubmitNextOnly,
  canVendorShowSaveAndNext,
  getVendorResubmitUploadPolicy,
  isVendorResubmitUrnStatus,
  type VendorUrnTabReviewGuidance,
} from '@/lib/urnTabReviewVendor';

export function resolveRenewProcessTabReadOnly(
  urnStatus: number,
  guidance: VendorUrnTabReviewGuidance | null,
  renewTabId: RenewTabId
): boolean {
  if (urnStatus === RENEW_URN_STATUS.PAYMENT_APPROVED) return false;

  if (urnStatus === RENEW_URN_STATUS.VENDOR_RESPONSE_PENDING) {
    const tabKey = renewTabReviewKey(renewTabId);
    if (!tabKey) return true;
    if (guidance?.restrictSaveAndNext) {
      return !canVendorShowSaveAndNext(guidance, tabKey);
    }
    return false;
  }

  return true;
}

export function renewTabShowsResubmitNextOnly(
  urnStatus: number,
  guidance: VendorUrnTabReviewGuidance | null,
  renewTabId: RenewTabId
): boolean {
  if (!isVendorResubmitUrnStatus(urnStatus) || !guidance?.restrictSaveAndNext) return false;
  const tabKey = renewTabReviewKey(renewTabId);
  if (!tabKey) return false;
  return canVendorShowResubmitNextOnly(guidance, tabKey);
}

export function getRenewTabResubmitUploadPolicy(
  urnStatus: number,
  guidance: VendorUrnTabReviewGuidance | null,
  renewTabId: RenewTabId
) {
  if (!isVendorResubmitUrnStatus(urnStatus) || !guidance?.restrictSaveAndNext) {
    return { uploadsDisabled: false, allowedDocumentSlotKeys: null as Set<string> | null };
  }
  const tabKey = renewTabReviewKey(renewTabId);
  if (!tabKey) {
    return { uploadsDisabled: true, allowedDocumentSlotKeys: null as Set<string> | null };
  }
  return getVendorResubmitUploadPolicy(guidance, tabKey);
}
