export const RENEW_STEWARDSHIP_TAB_ENABLED =
  process.env.NEXT_PUBLIC_RENEW_STEWARDSHIP_TAB_ENABLED === 'true';

export type RenewTabId =
  | 'quick-view'
  | 'payment'
  | 'product-performance'
  | 'manufacturing'
  | 'waste-management'
  | 'innovation'
  | 'product-stewardship';

export type RenewTabDef = {
  id: RenewTabId;
  label: string;
  segment: string;
};

export const RENEW_PROCESS_TABS: RenewTabDef[] = [
  { id: 'quick-view', label: 'QUICK VIEW', segment: 'quick-view' },
  { id: 'payment', label: 'PAYMENT', segment: 'payment' },
  { id: 'product-performance', label: 'PRODUCT PERFORMANCE', segment: 'product-performance' },
  { id: 'manufacturing', label: 'MANUFACTURING PROCESS', segment: 'manufacturing' },
  { id: 'waste-management', label: 'WASTE MANAGEMENT', segment: 'waste-management' },
  { id: 'innovation', label: 'INNOVATION', segment: 'innovation' },
  ...(RENEW_STEWARDSHIP_TAB_ENABLED
    ? [{ id: 'product-stewardship' as const, label: 'PRODUCT STEWARDSHIP', segment: 'product-stewardship' }]
    : []),
];

export function renewTabHref(urnNo: string, tab: RenewTabDef): string {
  return `/renew-process/${encodeURIComponent(urnNo)}/${tab.segment}`;
}
