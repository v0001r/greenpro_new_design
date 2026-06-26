import { parseVendorProfilePayload } from '@/lib/vendorProfile';

export const VENDOR_PARTNER_INACTIVE_LOGIN_MESSAGE =
  'Your team member account is inactive. Contact your vendor administrator.';

function toStatusNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  if (value === true) return 1;
  if (value === false) return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function pickString(...values: unknown[]): string {
  for (const value of values) {
    if (value == null) continue;
    const text = String(value).trim();
    if (text) return text;
  }
  return '';
}

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/** True when payload represents a vendor team member / partner login (not the primary vendor owner). */
export function isVendorPartnerSession(payload: unknown): boolean {
  const root = record(payload);
  if (!root) return false;

  const data = record(root.data) ?? root;
  const user = record(data.user) ?? record(data.partner) ?? record(root.user) ?? record(root.partner);
  const profile = parseVendorProfilePayload(payload);

  const type = pickString(
    user?.type,
    user?.role,
    user?.userType,
    user?.user_type,
    data.type,
    data.role,
    profile?.type,
    profile?.role,
    profile?.userType,
    profile?.user_type
  ).toLowerCase();

  if (type === 'partner' || type === 'team_member' || type === 'teammember') return true;

  return Boolean(
    user?.partnerId ??
      user?.partner_id ??
      data.partnerId ??
      data.partner_id ??
      profile?.partnerId ??
      profile?.partner_id ??
      data.isPartner ??
      data.is_partner ??
      profile?.isPartner ??
      profile?.is_partner
  );
}

/** Partner / team-member status from login user or profile payload (1 = active). */
export function getPartnerAccountStatus(payload: unknown): number | null {
  const root = record(payload);
  if (!root) return null;

  const data = record(root.data) ?? root;
  const user = record(data.user) ?? record(data.partner) ?? record(root.user) ?? record(root.partner);
  const profile = parseVendorProfilePayload(payload);
  const source = user ?? profile ?? data;

  const toggle = pickString(source?.statusToggle, source?.status_toggle).toLowerCase();
  if (toggle === 'on') return 1;
  if (toggle === 'off') return 0;

  const status = toStatusNumber(
    source?.currentStatus ??
      source?.current_status ??
      source?.partnerStatus ??
      source?.partner_status ??
      source?.status
  );
  return status ?? null;
}

export function isPartnerAccountActive(payload: unknown): boolean {
  if (!isVendorPartnerSession(payload)) return true;
  const status = getPartnerAccountStatus(payload);
  if (status === null) return true;
  return status === 1;
}

export function isPartnerLoginAllowed(loginUser: unknown): boolean {
  if (!loginUser || typeof loginUser !== 'object') return true;
  const user = loginUser as Record<string, unknown>;
  const type = pickString(user.type, user.role, user.userType, user.user_type).toLowerCase();
  const isPartner =
    type === 'partner' ||
    type === 'team_member' ||
    type === 'teammember' ||
    Boolean(user.partnerId ?? user.partner_id);

  if (!isPartner) return true;

  const status = toStatusNumber(
    user.currentStatus ?? user.current_status ?? user.partnerStatus ?? user.partner_status ?? user.status
  );
  if (status === undefined) return true;
  return status === 1;
}

/** API login error text for inactive / deactivated team members. */
export function isVendorPartnerInactiveLoginMessage(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  return (
    /team\s*member.*inactive|inactive.*team\s*member/i.test(t) ||
    /partner.*inactive|inactive.*partner/i.test(t) ||
    /account\s+(is\s+)?inactive/i.test(t) ||
    /account\s+(has\s+been\s+)?deactivated/i.test(t) ||
    /not\s+allowed\s+to\s+login/i.test(t) ||
    /login\s+(is\s+)?disabled/i.test(t)
  );
}
