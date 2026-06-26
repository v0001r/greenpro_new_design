import Cookies from 'js-cookie';
import { getVendorAccountStatus, isVendorAccountStatusKnown, parseVendorProfilePayload } from '@/lib/vendorProfile';
import { isPartnerAccountActive, isVendorPartnerSession } from '@/lib/vendorPartnerLogin';
import { logoutVendorInactiveAccount } from '@/lib/vendorSession';

/**
 * After a vendor profile GET, if the merged profile shows vendor_status === 0 (vendor owner)
 * or partner status === 0 (team member), end the session and send the user to login.
 * PATCH profile responses are partial and omit status fields — do not treat those as inactive.
 */
export function inspectVendorProfileResponseForInactiveLogout(
  data: unknown,
  requestUrl: string,
  requestMethod: string = 'get'
) {
  if (typeof window === 'undefined') return;
  if (!Cookies.get('accessToken')) return;
  if (String(requestMethod || 'get').toLowerCase() !== 'get') return;
  const u = String(requestUrl).toLowerCase();
  if (!u.includes('vendor/profile')) return;
  const profile = parseVendorProfilePayload(data);
  if (!profile) return;

  if (isVendorPartnerSession(data)) {
    if (!isPartnerAccountActive(data)) {
      logoutVendorInactiveAccount();
    }
    return;
  }

  if (isVendorAccountStatusKnown(profile) && getVendorAccountStatus(profile) === 0) {
    logoutVendorInactiveAccount();
  }
}
