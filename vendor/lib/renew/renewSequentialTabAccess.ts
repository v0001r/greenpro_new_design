import { RENEW_STEWARDSHIP_TAB_ENABLED } from '@/lib/renew/constants';
import { canVendorEditRenewProcessTabs } from '@/lib/renew/urnStatus';
import {
  buildRenewDetailsReadShape,
  readRenewProcessStatus,
} from '@/lib/renew/renewProcessSaveStatus';
import type { RenewQuickViewData } from '@/services/renew/renewQuickView.service';
import type { VendorRenewUrnDetailsResult } from '@/services/renew/renewUrnDetails.service';

export const SEQUENTIAL_RENEW_PROCESS_TABS = [
  'product-performance',
  'manufacturing',
  'waste-management',
  'innovation',
  ...(RENEW_STEWARDSHIP_TAB_ENABLED ? (['product-stewardship'] as const) : []),
] as const;

export type SequentialRenewTabId = (typeof SEQUENTIAL_RENEW_PROCESS_TABS)[number];

export function hasRenewProductPerformanceSaved(
  details: VendorRenewUrnDetailsResult | null,
  quickView: RenewQuickViewData | null
): boolean {
  const shape = buildRenewDetailsReadShape(details, quickView);
  return (
    readRenewProcessStatus(shape, quickView, ['product_performance', 'productPerformance'], 'productPerformanceStatus') ===
    1
  );
}

export function hasRenewManufacturingSaved(
  details: VendorRenewUrnDetailsResult | null,
  quickView: RenewQuickViewData | null
): boolean {
  const shape = buildRenewDetailsReadShape(details, quickView);
  return (
    readRenewProcessStatus(
      shape,
      quickView,
      ['process_manufacturing', 'process_renew_manufacturing'],
      'processManufacturingStatus'
    ) === 1
  );
}

export function hasRenewWasteSaved(
  details: VendorRenewUrnDetailsResult | null,
  quickView: RenewQuickViewData | null
): boolean {
  const shape = buildRenewDetailsReadShape(details, quickView);
  return (
    readRenewProcessStatus(
      shape,
      quickView,
      ['process_waste_management', 'process_renew_waste_management'],
      'processWasteManagementStatus'
    ) === 1
  );
}

export function hasRenewInnovationSaved(
  details: VendorRenewUrnDetailsResult | null,
  quickView: RenewQuickViewData | null
): boolean {
  const shape = buildRenewDetailsReadShape(details, quickView);
  return (
    readRenewProcessStatus(shape, quickView, ['process_innovation', 'process_renew_innovation'], 'processInnovationStatus') ===
    1
  );
}

export function hasRenewStewardshipSaved(
  details: VendorRenewUrnDetailsResult | null,
  quickView: RenewQuickViewData | null
): boolean {
  const shape = buildRenewDetailsReadShape(details, quickView);
  return (
    readRenewProcessStatus(
      shape,
      quickView,
      ['process_product_stewardship', 'process_renew_product_stewardship'],
      'productStewardshipStatus'
    ) === 1
  );
}

export function buildRenewSequentialTabFilledState(
  details: VendorRenewUrnDetailsResult | null,
  quickView: RenewQuickViewData | null
): Record<SequentialRenewTabId, boolean> {
  const state = {
    'product-performance': hasRenewProductPerformanceSaved(details, quickView),
    manufacturing: hasRenewManufacturingSaved(details, quickView),
    'waste-management': hasRenewWasteSaved(details, quickView),
    innovation: hasRenewInnovationSaved(details, quickView),
  } as Record<SequentialRenewTabId, boolean>;

  if (RENEW_STEWARDSHIP_TAB_ENABLED) {
    state['product-stewardship'] = hasRenewStewardshipSaved(details, quickView);
  }

  return state;
}

export function canAccessRenewSequentialTab(
  tabId: string,
  filledState: Record<string, boolean>
): boolean {
  if (tabId === 'quick-view' || tabId === 'payment') return true;

  const idx = SEQUENTIAL_RENEW_PROCESS_TABS.indexOf(tabId as SequentialRenewTabId);
  if (idx < 0) return true;
  if (idx === 0) return true;

  for (let i = 0; i < idx; i++) {
    const prevTab = SEQUENTIAL_RENEW_PROCESS_TABS[i];
    if (!filledState[prevTab]) return false;
  }
  return true;
}

export function getRenewTabLockReason(
  urnStatus: number,
  tabId: string,
  filledState: Record<string, boolean>
): string | null {
  if (canVendorAccessRenewTab(urnStatus, tabId, filledState)) return null;

  const isProcessTab = SEQUENTIAL_RENEW_PROCESS_TABS.includes(tabId as SequentialRenewTabId);
  if (isProcessTab && !canVendorEditRenewProcessTabs(urnStatus)) {
    return 'Unlocks after admin approves renewal payment.';
  }

  if (!canAccessRenewSequentialTab(tabId, filledState)) {
    return 'Complete the previous section first.';
  }

  return 'This tab is not available yet.';
}

export function canVendorAccessRenewTab(
  urnStatus: number,
  tabId: string,
  filledState: Record<string, boolean>
): boolean {
  if (tabId === 'quick-view' || tabId === 'payment') return true;

  const isProcessTab = SEQUENTIAL_RENEW_PROCESS_TABS.includes(tabId as SequentialRenewTabId);
  if (isProcessTab && !canVendorEditRenewProcessTabs(urnStatus)) {
    return false;
  }

  return canAccessRenewSequentialTab(tabId, filledState);
}

export function firstAccessibleRenewTabId(
  urnStatus: number,
  filledState: Record<string, boolean>
): string {
  const match = SEQUENTIAL_RENEW_PROCESS_TABS.find((tabId) =>
    canVendorAccessRenewTab(urnStatus, tabId, filledState)
  );
  return match ?? 'quick-view';
}

/**
 * When payment is approved, a sequential lock may be stale right after Save & Next
 * (context refetch has not re-rendered yet). Avoid bouncing the user to Quick View.
 */
export function shouldRedirectLockedRenewTab(
  urnStatus: number,
  activeTab: string,
  filledState: Record<string, boolean>
): boolean {
  if (canVendorAccessRenewTab(urnStatus, activeTab, filledState)) return false;

  const isProcessTab = SEQUENTIAL_RENEW_PROCESS_TABS.includes(activeTab as SequentialRenewTabId);
  if (isProcessTab && canVendorEditRenewProcessTabs(urnStatus)) {
    return false;
  }

  return true;
}

export function areAllRenewProcessTabsSavedForReview(
  details: VendorRenewUrnDetailsResult | null,
  quickView: RenewQuickViewData | null
): boolean {
  const filled = buildRenewSequentialTabFilledState(details, quickView);
  return SEQUENTIAL_RENEW_PROCESS_TABS.every((tabId) => filled[tabId]);
}
