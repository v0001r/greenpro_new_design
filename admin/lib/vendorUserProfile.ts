/**
 * Admin profile for staff maps to the backend `vendorusers` collection.
 * Override with `NEXT_PUBLIC_ADMIN_VENDOR_USER_PROFILE_PATH` if your API route differs.
 */
export const ADMIN_VENDOR_USER_PROFILE_PATH =
  process.env.NEXT_PUBLIC_ADMIN_VENDOR_USER_PROFILE_PATH?.trim() ||
  "/admin/vendor-user/profile";

export type VendorUserProfileFields = {
  name: string;
  designation: string;
  email: string;
  mobile: string;
};

/** Last 10 digits for Indian mobiles; strips country code and non-digits. */
export function normalizeVendorUserMobile(raw: unknown): string {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length >= 10) return digits.slice(-10);
  return digits;
}

export function mergeVendorUserIntoFlatRecord(u: Record<string, unknown>): Record<string, unknown> {
  const nested =
    u.vendorUser && typeof u.vendorUser === "object"
      ? (u.vendorUser as Record<string, unknown>)
      : u.vendoruser && typeof u.vendoruser === "object"
        ? (u.vendoruser as Record<string, unknown>)
        : u.vendor_users && typeof u.vendor_users === "object"
          ? (u.vendor_users as Record<string, unknown>)
          : null;
  return nested ? { ...u, ...nested } : { ...u };
}

function extractDesignationFromRecord(o: Record<string, unknown>): string {
  return String(
    o.designation ??
      o.designationName ??
      o.designation_name ??
      o.roleTitle ??
      o.jobTitle ??
      o.job_title ??
      o.title ??
      ""
  ).trim();
}

function extractMobileKeys(o: Record<string, unknown>): string {
  const raw =
    o.mobile ??
    o.mobileNo ??
    o.mobile_no ??
    o.mobileNumber ??
    o.mobile_number ??
    o.phone ??
    o.phoneNo ??
    o.phone_no ??
    o.phoneNumber ??
    o.phone_number ??
    o.contactNumber ??
    o.contact_no ??
    o.contact ??
    o.whatsapp ??
    o.whatsApp ??
    "";
  return normalizeVendorUserMobile(raw);
}

function pickRecord(data: unknown): Record<string, unknown> | null {
  if (!data || typeof data !== "object") return null;
  const root = data as Record<string, unknown>;
  const inner =
    root.data && typeof root.data === "object"
      ? (root.data as Record<string, unknown>)
      : root;
  return mergeVendorUserIntoFlatRecord(inner as Record<string, unknown>);
}

/**
 * Edit Profile form values sourced only from `localStorage.user`
 * (same payload persisted after successful `/auth/login`).
 */
export function formStateFromStoredLoginUser(u: Record<string, unknown>): VendorUserProfileFields {
  const vu = vendorUserFieldsFromAuthUser(u);
  return {
    name: String(u.name ?? "").trim(),
    designation:
      vu.designation ??
      String(u.designation ?? u.designation_name ?? u.designationName ?? "").trim(),
    email: String(u.email ?? "").trim(),
    mobile: vu.mobile ?? normalizeVendorUserMobile(u.mobile),
  };
}

/** Fields from JWT/login `user` when backend embeds vendorusers (staff). */
export function vendorUserFieldsFromAuthUser(u: Record<string, unknown>): {
  designation?: string;
  mobile?: string;
  vendorUserId?: string;
} {
  const flat = mergeVendorUserIntoFlatRecord(u);
  const designation = extractDesignationFromRecord(flat);
  const mobile = extractMobileKeys(flat);
  const vendorUserIdRaw =
    flat.vendorUserId ??
    flat.vendor_user_id ??
    flat.userId ??
    flat.staffId ??
    flat.vendorUser_id;
  const vendorUserId = String(vendorUserIdRaw ?? "").trim() || undefined;
  return {
    ...(designation ? { designation } : {}),
    ...(mobile ? { mobile } : {}),
    ...(vendorUserId ? { vendorUserId } : {}),
  };
}

/** Accepts vendor user / profile API payloads from typical Nest/Mongo handlers. */
export function parseVendorUserProfilePayload(data: unknown): VendorUserProfileFields | null {
  const o = pickRecord(data);
  if (!o) return null;

  const flat = mergeVendorUserIntoFlatRecord(o);
  const name = String(flat.name ?? flat.fullName ?? flat.full_name ?? "").trim();
  const email = String(flat.email ?? "").trim();
  const designation = extractDesignationFromRecord(flat);
  const mobile = extractMobileKeys(flat);

  if (!email && !name && !mobile) return null;

  return {
    name,
    designation,
    email,
    mobile,
  };
}
