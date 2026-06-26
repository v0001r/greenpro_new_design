import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

export type VendorSignupFieldErrors = {
  companyName?: string;
  email?: string;
  phone?: string;
};

export const VENDOR_SIGNUP_COMPANY_EXISTS_MSG = 'Company Name already exists';
export const VENDOR_SIGNUP_EMAIL_EXISTS_MSG = 'Email ID already exists';
export const VENDOR_SIGNUP_MOBILE_EXISTS_MSG = 'Mobile Number already exists';

const GENERIC_HTTP_ERROR_LABELS =
  /^(conflict|bad request|unauthorized|forbidden|not found|internal server error|error|validation failed)$/i;

function isGenericHttpLabel(text: string): boolean {
  return GENERIC_HTTP_ERROR_LABELS.test(text.trim());
}

function normalizePayloadBody(data: unknown): unknown {
  if (typeof data === 'string') {
    const t = data.trim();
    if (!t) return data;
    if (t.startsWith('{') || t.startsWith('[')) {
      try {
        return JSON.parse(t) as unknown;
      } catch {
        return data;
      }
    }
    return data;
  }
  return data;
}

/** Resolve register-vendor failure body (axios error or rejected JSON body). */
export function extractRegisterVendorErrorPayload(error: unknown): unknown {
  if (error == null) return null;

  if (typeof error === 'object') {
    const e = error as Record<string, unknown>;

    if (Array.isArray(e.message) || e.success === false) {
      return normalizePayloadBody(e);
    }

    const response = e.response;
    if (response && typeof response === 'object') {
      const data = normalizePayloadBody((response as { data?: unknown }).data);
      if (data != null) return data;
    }
    if (e.data != null) return normalizePayloadBody(e.data);
  }

  return normalizePayloadBody(error);
}

function isDuplicateHint(text: string): boolean {
  return /\b(already|exist|exists|duplicate|duplicated|taken|registered|in\s+use|unique)\b/i.test(text);
}

function fieldFromMessageText(msg: string): keyof VendorSignupFieldErrors | null {
  const t = msg.trim();
  if (!t || !isDuplicateHint(t)) return null;

  const lower = t.toLowerCase();
  if (lower.includes('company') || lower.includes('organization')) return 'companyName';
  if (lower.includes('email')) return 'email';
  if (lower.includes('phone') || lower.includes('mobile') || lower.includes('contact')) {
    return 'phone';
  }
  return null;
}

function messageForField(field: keyof VendorSignupFieldErrors): string {
  if (field === 'companyName') return VENDOR_SIGNUP_COMPANY_EXISTS_MSG;
  if (field === 'email') return VENDOR_SIGNUP_EMAIL_EXISTS_MSG;
  return VENDOR_SIGNUP_MOBILE_EXISTS_MSG;
}

function readMessageList(payload: unknown): string[] {
  if (payload == null || typeof payload !== 'object') return [];
  const o = payload as Record<string, unknown>;
  const raw = o.message ?? (o.data && typeof o.data === 'object'
    ? (o.data as Record<string, unknown>).message
    : undefined);

  if (Array.isArray(raw)) {
    return raw
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean);
  }

  if (typeof raw === 'string' && raw.trim()) {
    const t = raw.trim();
    if (/[.;,]|\s+\band\b/i.test(t)) {
      return t
        .split(/\.\s+|[,;]|\s+\band\b/i)
        .map((s) => s.trim().replace(/\.$/, ''))
        .filter(Boolean);
    }
    return [t];
  }

  return [];
}

/** Messages from register-vendor error body (array, single string, or compound string). */
export function readVendorSignupValidationMessages(payload: unknown): string[] {
  return readMessageList(payload);
}

/**
 * Map register-vendor error payloads to signup field messages (all applicable fields).
 * Handles `{ message: ["Email already exists", ...], error: "Conflict" }`.
 */
export function parseVendorSignupFieldErrors(data: unknown): VendorSignupFieldErrors {
  const out: VendorSignupFieldErrors = {};
  const list = readMessageList(data);

  for (const msg of list) {
    const field = fieldFromMessageText(msg);
    if (field) out[field] = messageForField(field);
  }

  if (list.length > 0) return out;

  if (data == null || typeof data !== 'object') return out;
  const o = data as Record<string, unknown>;
  const fallbackText = [
    typeof o.message === 'string' ? o.message : '',
    typeof o.error === 'string' ? o.error : '',
    ...(Array.isArray(o.errors) ? o.errors.map(String) : []),
  ]
    .filter(Boolean)
    .join(' ');

  if (!fallbackText || isGenericHttpLabel(fallbackText)) return out;

  for (const part of fallbackText.split(/\.\s+|[,;]|\s+\band\b/i)) {
    const field = fieldFromMessageText(part.trim().replace(/\.$/, ''));
    if (field) out[field] = messageForField(field);
  }

  return out;
}

export function hasVendorSignupFieldErrors(errors: VendorSignupFieldErrors): boolean {
  return Boolean(errors.companyName || errors.email || errors.phone);
}

/** Apply API duplicate errors under form fields; returns messages set per field. */
export function applyVendorSignupFieldErrors<T extends FieldValues>(
  payload: unknown,
  setError: UseFormSetError<T>
): VendorSignupFieldErrors {
  const fieldErrors = parseVendorSignupFieldErrors(payload);

  if (fieldErrors.companyName) {
    setError('companyName' as Path<T>, { type: 'server', message: fieldErrors.companyName });
  }
  if (fieldErrors.email) {
    setError('email' as Path<T>, { type: 'server', message: fieldErrors.email });
  }
  if (fieldErrors.phone) {
    setError('phone' as Path<T>, { type: 'server', message: fieldErrors.phone });
  }

  return fieldErrors;
}

/** True when backend sent a validation list (do not show generic "Conflict" banner). */
export function isRegisterVendorValidationPayload(payload: unknown): boolean {
  return readMessageList(payload).length > 0;
}
