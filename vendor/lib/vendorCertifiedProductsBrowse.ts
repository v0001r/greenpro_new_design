import { vendorProcessTabs } from '@/components/urn-details/vendorProcessTabs';

const PROCESS_TAB_IDS = vendorProcessTabs.map((tab) => tab.id);

export function getVendorProcessTabIndex(tabId: string): number {
  return PROCESS_TAB_IDS.indexOf(tabId);
}

export function getVendorProcessTabIdAtOffset(tabId: string, offset: number): string | null {
  const index = getVendorProcessTabIndex(tabId);
  if (index < 0) return null;
  const nextIndex = index + offset;
  if (nextIndex < 0 || nextIndex >= PROCESS_TAB_IDS.length) return null;
  return PROCESS_TAB_IDS[nextIndex] ?? null;
}

/** Tailwind classes: block editing inputs while keeping section accordions usable. */
export const VENDOR_CERTIFIED_PRODUCTS_BROWSE_READONLY_CLASS =
  '[&_input:not([type=checkbox]):not([type=radio])]:pointer-events-none [&_input:not([type=checkbox]):not([type=radio])]:bg-gray-50 [&_input:not([type=checkbox]):not([type=radio])]:text-gray-700 [&_textarea]:pointer-events-none [&_textarea]:bg-gray-50 [&_textarea]:text-gray-700 [&_select]:pointer-events-none [&_select]:bg-gray-50 [&_select]:text-gray-700 [&_[contenteditable=true]]:pointer-events-none';
