import { getPublicApiBaseUrl } from '@/lib/apiEnv';

export type VendorProfileRecord = Record<string, unknown>;

function toStatusNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function isRecord(value: unknown): value is VendorProfileRecord {
  return value != null && typeof value === 'object' && !Array.isArray(value);
}

function pickString(...values: unknown[]): string {
  for (const value of values) {
    if (value == null) continue;
    const text = String(value).trim();
    if (text) return text;
  }
  return '';
}

/** Turn relative upload paths from the API into an absolute URL for <img src>. */
export function resolveVendorMediaUrl(value: unknown): string | null {
  const raw = pickString(value);
  if (!raw || !looksLikeVendorUploadReference(raw)) return null;
  if (/^https?:\/\//i.test(raw)) return raw;
  const apiBase = getPublicApiBaseUrl().replace(/\/+$/, '');
  const root = apiBase.replace(/\/api$/i, '');
  const path = raw.startsWith('/') ? raw : `/${raw}`;
  return `${root}${path}`;
}

function isManufacturerLike(rec: VendorProfileRecord): boolean {
  return (
    rec.manufacturerName != null ||
    rec.manufacturer_name != null ||
    rec.manufacturerStatus != null ||
    rec.manufacturer_status != null ||
    rec.gpInternalId != null ||
    rec.gp_internal_id != null ||
    rec.manufacturerInitial != null ||
    rec.manufacturer_initial != null
  );
}

function isVendorContactLike(rec: VendorProfileRecord): boolean {
  return (
    rec.vendor_name != null ||
    rec.vendorName != null ||
    rec.vendor_email != null ||
    rec.vendorEmail != null ||
    rec.vendor_phone != null ||
    rec.vendorPhone != null ||
    rec.vendor_designation != null ||
    rec.vendorDesignation != null ||
    rec.vendor_gst != null ||
    rec.vendorGst != null ||
    rec.vendorGstNo != null ||
    rec.vendor_gst_no != null
  );
}

function mergeRecords(...records: Array<VendorProfileRecord | null | undefined>): VendorProfileRecord {
  const merged: VendorProfileRecord = {};
  for (const rec of records) {
    if (!rec) continue;
    for (const [key, value] of Object.entries(rec)) {
      if (value == null || value === '') continue;
      const existing = merged[key];
      if (existing != null && existing !== '') continue;
      merged[key] = value;
    }
  }
  return merged;
}

function pickNestedString(source: VendorProfileRecord | null | undefined, ...keys: string[]): string {
  if (!source) return '';
  for (const key of keys) {
    const value = pickNestedStringForKey(source, key);
    if (value) return value;
  }
  return '';
}

function pickNestedStringForKey(source: VendorProfileRecord | null | undefined, key: string): string {
  if (!source) return '';
  const raw = source[key];
  if (raw == null) return '';
  if (typeof raw === 'string' || typeof raw === 'number') {
    const text = String(raw).trim();
    return text || '';
  }
  if (isRecord(raw)) {
    return pickString(raw.url, raw.path, raw.file, raw.filename, raw.location, raw.href);
  }
  return '';
}

/** Prefer upload paths/URLs over plain PAN numbers when reading document fields. */
export function looksLikeVendorUploadReference(value: string): boolean {
  const v = value.trim();
  if (!v) return false;
  if (/^[A-Z]{5}\d{4}[A-Z]$/i.test(v)) return false;
  if (/^https?:\/\//i.test(v)) {
    return (
      /\/uploads\//i.test(v) ||
      /\.(pdf|jpe?g|png|webp)($|\?|#)/i.test(v) ||
      /cloudfront\.net|amazonaws\.com/i.test(v)
    );
  }
  if (/[\\/]/.test(v)) return true;
  if (/\.(pdf|jpe?g|png|webp)$/i.test(v)) return true;
  return v.startsWith('uploads/');
}

function pickProfileDocumentRaw(
  profile: VendorProfileRecord,
  manufacturerNested: VendorProfileRecord | null,
  vendorNested: VendorProfileRecord | null,
  docsNested: VendorProfileRecord | null,
  ...keys: string[]
): string {
  const sources = [profile, manufacturerNested, vendorNested, docsNested];
  for (const key of keys) {
    for (const source of sources) {
      const value = pickNestedStringForKey(source, key);
      if (value && looksLikeVendorUploadReference(value)) return value;
    }
  }
  return '';
}

function assignMissingTarget(target: VendorProfileRecord, source: VendorProfileRecord): void {
  for (const [key, value] of Object.entries(source)) {
    if (value == null || value === '') continue;
    if (target[key] == null || target[key] === '') {
      target[key] = value;
    }
  }
}

function isContactPersonRecord(rec: VendorProfileRecord | null | undefined): boolean {
  if (!rec) return false;
  const hasName = hasText(pickString(rec.name));
  const hasEmail = hasText(pickString(rec.email_id, rec.emailId, rec.email));
  const hasPhone = hasText(pickString(rec.phone_number, rec.phoneNumber, rec.phone));
  const hasDesignation = hasText(pickString(rec.designation));
  return hasName && hasEmail && hasPhone && hasDesignation;
}

/** Hoist nested manufacturer/vendor/contacts/documents onto one flat profile record. */
function flattenVendorProfileRecord(profile: VendorProfileRecord): VendorProfileRecord {
  const out: VendorProfileRecord = { ...profile };

  for (const key of ['manufacturer', 'manufacturerData', 'manufacturer_data'] as const) {
    const nested = profile[key];
    if (isRecord(nested)) assignMissingTarget(out, nested);
  }

  for (const key of ['vendor', 'vendorData', 'vendor_data'] as const) {
    const nested = profile[key];
    if (isRecord(nested)) assignMissingTarget(out, nested);
  }

  const contactsRoot = profile.contacts ?? profile.contactPersons ?? profile.contact_persons;
  const contactsBlock = isRecord(contactsRoot) ? contactsRoot : null;
  const contactsArray = Array.isArray(contactsRoot) ? contactsRoot : null;

  const technicalCandidates = [
    profile.technicalContact,
    profile.technical_contact,
    contactsBlock?.technicalContact,
    contactsBlock?.technical_contact,
    contactsBlock?.technical,
  ].filter(isRecord) as VendorProfileRecord[];

  const marketingCandidates = [
    profile.marketingContact,
    profile.marketing_contact,
    contactsBlock?.marketingContact,
    contactsBlock?.marketing_contact,
    contactsBlock?.marketing,
  ].filter(isRecord) as VendorProfileRecord[];

  if (contactsArray) {
    for (const item of contactsArray) {
      if (!isRecord(item)) continue;
      const type = pickString(item.type, item.contactType, item.contact_type, item.role).toLowerCase();
      if (/tech/.test(type)) technicalCandidates.unshift(item);
      else if (/market/.test(type)) marketingCandidates.unshift(item);
      else if (!technicalCandidates.some(isContactPersonRecord)) technicalCandidates.push(item);
      else if (!marketingCandidates.some(isContactPersonRecord)) marketingCandidates.push(item);
    }
  }

  const technical = technicalCandidates.find(isContactPersonRecord) ?? technicalCandidates.find((rec) => hasText(pickString(rec.name)));
  const marketing = marketingCandidates.find(isContactPersonRecord) ?? marketingCandidates.find((rec) => hasText(pickString(rec.name)));
  if (technical && !out.technicalContact) out.technicalContact = technical;
  if (marketing && !out.marketingContact) out.marketingContact = marketing;

  const docs = profile.documents ?? profile.uploads ?? profile.media ?? profile.files;
  if (isRecord(docs)) assignMissingTarget(out, docs);

  return out;
}

function extractProfileRoot(payload: unknown): VendorProfileRecord | null {
  if (!isRecord(payload)) return null;
  for (const key of ['data', 'profile', 'result', 'payload'] as const) {
    const nested = payload[key];
    if (isRecord(nested)) return nested;
  }
  return payload;
}

function collectProfileRecords(payload: unknown): VendorProfileRecord[] {
  if (!isRecord(payload) && !Array.isArray(payload)) return [];

  const found: VendorProfileRecord[] = [];
  const queue: unknown[] = [payload];
  const seen = new Set<unknown>();

  while (queue.length > 0) {
    const current = queue.shift();
    if (current == null || typeof current !== 'object' || seen.has(current)) continue;
    seen.add(current);

    if (Array.isArray(current)) {
      for (const item of current) queue.push(item);
      continue;
    }

    const rec = current as VendorProfileRecord;
    if (isManufacturerLike(rec) || isVendorContactLike(rec)) {
      found.push(rec);
    }

    for (const key of [
      'data',
      'profile',
      'result',
      'payload',
      'manufacturer',
      'manufacturers',
      'manufacturerData',
      'manufacturer_data',
      'vendor',
      'vendors',
      'vendorData',
      'vendor_data',
      'contacts',
      'contactPersons',
      'contact_persons',
      'documents',
      'uploads',
      'media',
      'files',
      'technicalContact',
      'technical_contact',
      'marketingContact',
      'marketing_contact',
    ] as const) {
      const nested = rec[key];
      if (isRecord(nested)) queue.push(nested);
      else if (Array.isArray(nested)) queue.push(nested);
    }
  }

  return found;
}

/** Resolve the logged-in vendor's manufacturer record from common profile API shapes. */
export function parseVendorProfilePayload(payload: unknown): VendorProfileRecord | null {
  const envelope = isRecord(payload) ? payload : null;
  const root = extractProfileRoot(payload);
  const records = collectProfileRecords(payload);
  if (!envelope && !root && !records.length) return null;

  const manufacturerRecords = records.filter(isManufacturerLike);
  const vendorContactRecords = records.filter(isVendorContactLike);

  const merged = flattenVendorProfileRecord(
    mergeRecords(envelope, root, ...vendorContactRecords, ...manufacturerRecords, ...records)
  );

  return Object.keys(merged).length ? merged : null;
}

export function getVendorManufacturerStatus(profile: VendorProfileRecord | null): number {
  if (!profile) return 0;
  return toStatusNumber(profile.manufacturerStatus ?? profile.manufacturer_status) ?? 0;
}

export function getVendorAccountStatus(profile: VendorProfileRecord | null): number {
  if (!profile) return 0;
  const toggle = pickString(profile.statusToggle, profile.status_toggle).toLowerCase();
  if (toggle === 'on') return 1;
  if (toggle === 'off') return 0;
  return toStatusNumber(profile.vendor_status ?? profile.vendorStatus) ?? 0;
}

/** True when vendor_status (or status toggle) is present in the payload — not inferred as inactive. */
export function isVendorAccountStatusKnown(profile: VendorProfileRecord | null): boolean {
  if (!profile) return false;
  const toggle = pickString(profile.statusToggle, profile.status_toggle).toLowerCase();
  if (toggle === 'on' || toggle === 'off') return true;
  const raw = profile.vendor_status ?? profile.vendorStatus;
  if (raw === null || raw === undefined || raw === '') return false;
  return toStatusNumber(raw) !== undefined;
}

const VENDOR_DASHBOARD_PROFILE_READY_KEY = 'vendorDashboardProfileReady';

export function markVendorDashboardProfileReady(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(VENDOR_DASHBOARD_PROFILE_READY_KEY, '1');
}

export function clearVendorDashboardProfileReady(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(VENDOR_DASHBOARD_PROFILE_READY_KEY);
}

export function isVendorDashboardProfileReadyCached(): boolean {
  if (typeof window === 'undefined') return false;
  return sessionStorage.getItem(VENDOR_DASHBOARD_PROFILE_READY_KEY) === '1';
}

/** Sidebar / post-login gate: both manufacturer and vendor status must be 1. */
export function isVendorAccountFullyActive(payload: unknown): boolean {
  const profile = parseVendorProfilePayload(payload);
  return getVendorManufacturerStatus(profile) === 1 && getVendorAccountStatus(profile) === 1;
}

/** Why login is blocked when account is not fully active (manufacturerStatus + vendor_status). */
export type VendorLoginBlockReason = 'pending_admin' | 'access_restricted';

/**
 * When not (manufacturerStatus===1 && vendor_status===1), maps API state to a login message.
 * - (0,0) → pending admin approval
 * - (1,0) → temporary access restriction
 * - Other combinations (e.g. 0,1) → treat as pending manufacturer-side approval
 */
export function getVendorLoginBlockReason(payload: unknown): VendorLoginBlockReason | null {
  if (isVendorAccountFullyActive(payload)) return null;
  const profile = parseVendorProfilePayload(payload);
  const m = getVendorManufacturerStatus(profile);
  const v = getVendorAccountStatus(profile);
  if (m === 0 && v === 0) return 'pending_admin';
  if (m === 1 && v === 0) return 'access_restricted';
  return 'pending_admin';
}

export function getVendorLoginBlockMessage(payload: unknown): string | null {
  const reason = getVendorLoginBlockReason(payload);
  if (!reason) return null;
  if (reason === 'pending_admin') return 'Admin approval is pending';
  return 'Access restricted temporarily, contact admin';
}

export type VendorProfileFormValues = {
  companyName: string;
  name: string;
  designation: string;
  email: string;
  mobile: string;
  companyLogoUrl: string | null;
  gstDocumentUrl: string | null;
  panDocumentUrl: string | null;
  /** GSTIN on record (used with billing state for GST certificate rules). */
  gstNumber: string;
  /** Billing state as returned by API (code or name). */
  billingStateRaw: string;
  technicalContactName: string;
  technicalContactEmail: string;
  technicalContactPhone: string;
  technicalContactDesignation: string;
  marketingContactName: string;
  marketingContactEmail: string;
  marketingContactPhone: string;
  marketingContactDesignation: string;
};

function hasText(value: string): boolean {
  return Boolean(String(value ?? "").trim());
}

/** Basic tab fields + uploads required before dashboard (matches Edit Profile required UI). */
export function isVendorBasicProfileComplete(values: VendorProfileFormValues): boolean {
  return (
    hasText(values.companyName) &&
    hasText(values.name) &&
    hasText(values.designation) &&
    hasText(values.email) &&
    hasText(values.mobile) &&
    Boolean(values.companyLogoUrl) &&
    Boolean(values.gstDocumentUrl) &&
    Boolean(values.panDocumentUrl)
  );
}

/** Contact persons tab — backend often gates dashboard until these are saved. */
export function isVendorContactsProfileComplete(values: VendorProfileFormValues): boolean {
  return (
    hasText(values.technicalContactName) &&
    hasText(values.technicalContactEmail) &&
    hasText(values.technicalContactPhone) &&
    hasText(values.technicalContactDesignation) &&
    hasText(values.marketingContactName) &&
    hasText(values.marketingContactEmail) &&
    hasText(values.marketingContactPhone) &&
    hasText(values.marketingContactDesignation)
  );
}

export function isVendorProfileCompleteForDashboard(values: VendorProfileFormValues): boolean {
  return isVendorBasicProfileComplete(values) && isVendorContactsProfileComplete(values);
}

export function getVendorProfileMissingSections(
  values: VendorProfileFormValues
): Array<'basic' | 'contacts'> {
  const missing: Array<'basic' | 'contacts'> = [];
  if (!isVendorBasicProfileComplete(values)) missing.push('basic');
  if (!isVendorContactsProfileComplete(values)) missing.push('contacts');
  return missing;
}

/**
 * Whether dashboard and other main-shell routes should be reachable (matches dashboard 403
 * "account details" gate): manufacturer + vendor active, and profile + contact persons complete.
 */
export function isVendorMainSidebarAccessible(payload: unknown): boolean {
  if (isVendorDashboardProfileReadyCached()) return true;
  if (!isVendorAccountFullyActive(payload)) return false;
  return isVendorProfileCompleteForDashboard(getVendorProfileFormValues(payload));
}

/** Map manufacturer collection fields into the vendor Edit Profile form. */
export function getVendorProfileFormValues(payload: unknown): VendorProfileFormValues {
  const profile = parseVendorProfilePayload(payload);
  if (!profile) {
    return {
      companyName: '',
      name: '',
      designation: '',
      email: '',
      mobile: '',
      companyLogoUrl: null,
      gstDocumentUrl: null,
      panDocumentUrl: null,
      gstNumber: '',
      billingStateRaw: '',
      technicalContactName: '',
      technicalContactEmail: '',
      technicalContactPhone: '',
      technicalContactDesignation: '',
      marketingContactName: '',
      marketingContactEmail: '',
      marketingContactPhone: '',
      marketingContactDesignation: '',
    };
  }

  const billingAddressRaw = profile.billingAddress ?? profile.billing_address;
  const billingAddress = isRecord(billingAddressRaw) ? billingAddressRaw : null;
  const registeredAddressRaw = profile.registeredAddress ?? profile.registered_address;
  const registeredAddress = isRecord(registeredAddressRaw) ? registeredAddressRaw : null;
  const manufacturerNestedRaw = profile.manufacturer ?? profile.manufacturerData ?? profile.manufacturer_data;
  const manufacturerNested = isRecord(manufacturerNestedRaw) ? manufacturerNestedRaw : null;
  const vendorNestedRaw = profile.vendor ?? profile.vendorData ?? profile.vendor_data;
  const vendorNested = isRecord(vendorNestedRaw) ? vendorNestedRaw : null;
  const docsNestedRaw = profile.documents ?? profile.uploads ?? profile.media ?? profile.files;
  const docsNested = isRecord(docsNestedRaw) ? docsNestedRaw : null;

  const logoRaw = pickProfileDocumentRaw(
    profile,
    manufacturerNested,
    vendorNested,
    docsNested,
    'companyLogo',
    'company_logo',
    'manufacturerLogo',
    'manufacturer_logo',
    'logo',
    'logoUrl',
    'logo_url',
    'vendor_logo',
    'vendorLogo',
    'manufacturerImage',
    'manufacturer_image',
    'image'
  );
  const gstDocRaw = pickProfileDocumentRaw(
    profile,
    manufacturerNested,
    vendorNested,
    docsNested,
    'gstDocument',
    'gst_document',
    'gstCertificate',
    'gst_certificate',
    'vendorGstDocument',
    'vendor_gst_document',
    'gstPdf',
    'gst_pdf',
    'gst',
    'vendor_gst_pdf',
    'vendorGstPdf'
  );
  const panDocRaw = pickProfileDocumentRaw(
    profile,
    manufacturerNested,
    vendorNested,
    docsNested,
    'panDocument',
    'pan_document',
    'vendorPanDocument',
    'vendor_pan_document',
    'vendorPan',
    'vendor_pan',
    'panPdf',
    'pan_pdf',
    'panCard',
    'pan_card',
    'panFile',
    'pan_file',
    'pan',
    'panImage',
    'pan_image',
    'panNumber',
    'pan_number'
  );

  const gstNumberRaw = pickString(
    profile.vendorGst,
    profile.vendor_gst,
    profile.vendorGstNo,
    profile.vendor_gst_no,
    profile.gstNo,
    profile.gst_no,
    profile.gstin,
    profile.GSTIN,
    profile.manufacturerGst,
    profile.manufacturer_gst,
    profile.companyGst,
    profile.company_gst
  );

  const billingStateRaw = pickString(
    profile.billingStateCode,
    profile.billing_state_code,
    profile.billingState,
    profile.billing_state,
    profile.billingLocation,
    profile.billing_location,
    profile.registeredState,
    profile.registered_state,
    profile.companyState,
    profile.company_state,
    profile.stateCode,
    profile.state_code,
    profile.manufacturerState,
    profile.manufacturer_state,
    billingAddress ? pickString(billingAddress.state, billingAddress.stateCode, billingAddress.state_code) : '',
    registeredAddress ? pickString(registeredAddress.state, registeredAddress.stateCode, registeredAddress.state_code) : '',
    manufacturerNested
      ? pickString(
          manufacturerNested.billingState,
          manufacturerNested.billing_state,
          manufacturerNested.state,
          manufacturerNested.stateName,
          manufacturerNested.state_name
        )
      : ''
  );

  const contactsRootRaw = profile.contacts ?? profile.contactPersons ?? profile.contact_persons;
  const contactsBlock = isRecord(contactsRootRaw) ? contactsRootRaw : null;
  const technicalContactObjRaw =
    profile.technicalContact ??
    profile.technical_contact ??
    contactsBlock?.technicalContact ??
    contactsBlock?.technical_contact ??
    contactsBlock?.technical;
  const technicalContactObj = isRecord(technicalContactObjRaw) ? technicalContactObjRaw : null;
  const marketingContactObjRaw =
    profile.marketingContact ??
    profile.marketing_contact ??
    contactsBlock?.marketingContact ??
    contactsBlock?.marketing_contact ??
    contactsBlock?.marketing;
  const marketingContactObj = isRecord(marketingContactObjRaw) ? marketingContactObjRaw : null;

  return {
    companyName: pickString(
      profile.manufacturerName,
      profile.manufacturer_name,
      profile.companyName,
      profile.company_name
    ),
    name: pickString(profile.vendor_name, profile.vendorName),
    designation: pickString(profile.vendor_designation, profile.vendorDesignation),
    email: pickString(
      profile.vendor_email,
      profile.vendorEmail,
      profile.email,
      profile.userEmail,
      profile.user_email
    ),
    mobile: pickString(profile.vendor_phone, profile.vendorPhone, profile.mobile),
    companyLogoUrl: resolveVendorMediaUrl(logoRaw),
    gstDocumentUrl: resolveVendorMediaUrl(gstDocRaw),
    panDocumentUrl: resolveVendorMediaUrl(panDocRaw),
    gstNumber: gstNumberRaw,
    billingStateRaw,
    technicalContactName: pickString(
      technicalContactObj?.name,
      technicalContactObj?.contactPersonName,
      technicalContactObj?.contact_person_name,
      profile.technicalContactName,
      profile.technical_contact_name,
      profile.techContactName,
      profile.tech_contact_name
    ),
    technicalContactEmail: pickString(
      technicalContactObj?.email_id,
      technicalContactObj?.emailId,
      technicalContactObj?.email,
      technicalContactObj?.contactPersonEmail,
      technicalContactObj?.contact_person_email,
      profile.technicalContactEmail,
      profile.technical_contact_email,
      profile.techContactEmail,
      profile.tech_contact_email
    ),
    technicalContactPhone: pickString(
      technicalContactObj?.phone_number,
      technicalContactObj?.phoneNumber,
      technicalContactObj?.phone,
      technicalContactObj?.contactPersonPhone,
      technicalContactObj?.contact_person_phone,
      profile.technicalContactPhone,
      profile.technical_contact_phone,
      profile.techContactPhone,
      profile.tech_contact_phone
    ),
    technicalContactDesignation: pickString(
      technicalContactObj?.designation,
      technicalContactObj?.contactPersonDesignation,
      technicalContactObj?.contact_person_designation,
      profile.technicalContactDesignation,
      profile.technical_contact_designation,
      profile.techContactDesignation,
      profile.tech_contact_designation
    ),
    marketingContactName: pickString(
      marketingContactObj?.name,
      marketingContactObj?.contactPersonName,
      marketingContactObj?.contact_person_name,
      profile.marketingContactName,
      profile.marketing_contact_name,
      profile.marketing_name
    ),
    marketingContactEmail: pickString(
      marketingContactObj?.email_id,
      marketingContactObj?.emailId,
      marketingContactObj?.email,
      marketingContactObj?.contactPersonEmail,
      marketingContactObj?.contact_person_email,
      profile.marketingContactEmail,
      profile.marketing_contact_email,
      profile.marketing_email
    ),
    marketingContactPhone: pickString(
      marketingContactObj?.phone_number,
      marketingContactObj?.phoneNumber,
      marketingContactObj?.phone,
      marketingContactObj?.contactPersonPhone,
      marketingContactObj?.contact_person_phone,
      profile.marketingContactPhone,
      profile.marketing_contact_phone,
      profile.marketing_phone
    ),
    marketingContactDesignation: pickString(
      marketingContactObj?.designation,
      marketingContactObj?.contactPersonDesignation,
      marketingContactObj?.contact_person_designation,
      profile.marketingContactDesignation,
      profile.marketing_contact_designation,
      profile.marketing_designation
    ),
  };
}

/**
 * Build auth `User` for shell UI (header) from `/api/vendor/profile` or login payload.
 * Uses the same name/email resolution as Edit Profile.
 */
export function vendorAuthUserFromProfilePayload(payload: unknown): {
  id: string;
  name: string;
  email: string;
  type: string;
} | null {
  const profile = parseVendorProfilePayload(payload);
  if (!profile) return null;
  const v = getVendorProfileFormValues(payload);
  const id = pickString(
    profile.id,
    profile.userId,
    profile.user_id,
    profile.vendorId,
    profile.vendor_id,
    profile.manufacturerId,
    profile.manufacturer_id,
    profile._id,
    profile.uuid
  );
  const name = pickString(v.name, v.companyName);
  const email = v.email;
  if (!name && !email) return null;
  const displayName = name || (email.includes('@') ? email.split('@')[0] : email) || 'Account';
  return {
    id: id || 'vendor',
    name: displayName,
    email,
    type: 'vendor',
  };
}
