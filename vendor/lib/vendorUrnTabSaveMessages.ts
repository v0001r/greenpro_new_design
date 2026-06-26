import { vendorProcessTabs } from '@/components/urn-details/vendorProcessTabs';

export function getVendorProcessTabLabel(tabId: string): string {
  return vendorProcessTabs.find((tab) => tab.id === tabId)?.label ?? tabId;
}

export function formatVendorProcessTabSavedMessage(
  tabId: string,
  options?: { detail?: string },
): string {
  const base = `${getVendorProcessTabLabel(tabId)} Saved Successfully`;
  if (!options?.detail) return base;
  return `${base} ${options.detail}`;
}

export function formatVendorProcessTabAlreadyUpToDateMessage(tabId: string): string {
  return `${getVendorProcessTabLabel(tabId)} is already up to date`;
}
