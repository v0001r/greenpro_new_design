import type { FieldValues, Path, UseFormClearErrors, UseFormSetError } from 'react-hook-form';
import {
  extractRegisterVendorErrorPayload,
  readVendorSignupValidationMessages,
  VENDOR_SIGNUP_EMAIL_EXISTS_MSG,
  VENDOR_SIGNUP_MOBILE_EXISTS_MSG,
} from '@/lib/parseVendorSignupFieldErrors';

export type TeamMemberFieldErrors = {
  name?: string;
  email?: string;
  mobile?: string;
  password?: string;
};

export const TEAM_MEMBER_EMAIL_ALREADY_EXISTS = VENDOR_SIGNUP_EMAIL_EXISTS_MSG;
export const TEAM_MEMBER_MOBILE_ALREADY_EXISTS = VENDOR_SIGNUP_MOBILE_EXISTS_MSG;

function isDuplicateHint(text: string): boolean {
  return /\b(already|exist|exists|duplicate|duplicated|taken|registered|in\s+use|unique)\b/i.test(
    text
  );
}

function fieldFromDuplicateMessage(msg: string): keyof TeamMemberFieldErrors | null {
  const t = msg.trim();
  if (!t || !isDuplicateHint(t)) return null;

  const lower = t.toLowerCase();
  if (lower.includes('email')) return 'email';
  if (lower.includes('mobile') || lower.includes('phone')) return 'mobile';
  if (lower.includes('password')) return 'password';
  if (lower.includes('name')) return 'name';
  return null;
}

function messageForDuplicateField(field: keyof TeamMemberFieldErrors, msg: string): string {
  if (field === 'email') return TEAM_MEMBER_EMAIL_ALREADY_EXISTS;
  if (field === 'mobile') return TEAM_MEMBER_MOBILE_ALREADY_EXISTS;
  return msg.trim();
}

function readStructuredFieldErrors(payload: unknown): TeamMemberFieldErrors {
  if (!payload || typeof payload !== 'object') return {};
  const o = payload as Record<string, unknown>;
  const errorsRoot = o.errors ?? o.fieldErrors ?? o.validationErrors;
  if (!errorsRoot || typeof errorsRoot !== 'object' || Array.isArray(errorsRoot)) return {};

  const out: TeamMemberFieldErrors = {};
  const rec = errorsRoot as Record<string, unknown>;
  for (const [key, value] of Object.entries(rec)) {
    const text = Array.isArray(value)
      ? value.map((item) => String(item)).join(' ').trim()
      : String(value ?? '').trim();
    if (!text) continue;
    if (key === 'email' || key === 'email_id') out.email = text;
    if (key === 'mobile' || key === 'phone' || key === 'phone_number') {
      out.mobile = isDuplicateHint(text) ? TEAM_MEMBER_MOBILE_ALREADY_EXISTS : text;
    }
    if (key === 'password') out.password = text;
    if (key === 'name') out.name = text;
  }
  return out;
}

/** Map partner/team-member API conflict messages to form fields. */
export function parseTeamMemberFieldErrors(payload: unknown): TeamMemberFieldErrors {
  const out: TeamMemberFieldErrors = { ...readStructuredFieldErrors(payload) };
  const list = readVendorSignupValidationMessages(payload);

  for (const msg of list) {
    const field = fieldFromDuplicateMessage(msg);
    if (field && !out[field]) out[field] = messageForDuplicateField(field, msg);
  }

  return out;
}

export function hasTeamMemberFieldErrors(errors: TeamMemberFieldErrors): boolean {
  return Boolean(errors.name || errors.email || errors.mobile || errors.password);
}

export function mergeTeamMemberFieldErrors(
  ...parts: TeamMemberFieldErrors[]
): TeamMemberFieldErrors {
  const out: TeamMemberFieldErrors = {};
  for (const part of parts) {
    if (part.name && !out.name) out.name = part.name;
    if (part.email && !out.email) out.email = part.email;
    if (part.mobile && !out.mobile) out.mobile = part.mobile;
    if (part.password && !out.password) out.password = part.password;
  }
  return out;
}

/** Apply parsed team-member field errors (email + mobile together when both exist). */
export function applyParsedTeamMemberFieldErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  clearErrors: UseFormClearErrors<T> | undefined,
  fieldErrors: TeamMemberFieldErrors
): void {
  const duplicateFields: Path<T>[] = [];
  if (fieldErrors.email) duplicateFields.push('email' as Path<T>);
  if (fieldErrors.mobile) duplicateFields.push('mobile' as Path<T>);
  if (duplicateFields.length && clearErrors) {
    clearErrors(duplicateFields);
  }

  let shouldFocus = true;
  const apply = (field: keyof TeamMemberFieldErrors, path: Path<T>) => {
    const message = fieldErrors[field];
    if (!message) return;
    setError(path, { type: 'server', message }, { shouldFocus });
    shouldFocus = false;
  };

  apply('name', 'name' as Path<T>);
  apply('email', 'email' as Path<T>);
  apply('mobile', 'mobile' as Path<T>);
  apply('password', 'password' as Path<T>);
}

/** Apply API duplicate/validation errors under team-member form fields. */
export function applyTeamMemberFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  clearErrors?: UseFormClearErrors<T>
): TeamMemberFieldErrors {
  const payload = extractRegisterVendorErrorPayload(error);
  const fieldErrors = parseTeamMemberFieldErrors(payload);
  applyParsedTeamMemberFieldErrors(setError, clearErrors, fieldErrors);
  return fieldErrors;
}
