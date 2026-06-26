/** Fired after vendor profile / contacts are saved so shell (e.g. sidebar) can refetch access. */
export const VENDOR_PROFILE_ACCESS_REFRESH_EVENT = 'vendor-profile-access-refresh';

export function dispatchVendorProfileAccessRefresh(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(VENDOR_PROFILE_ACCESS_REFRESH_EVENT));
}
