/**
 * Shared new-password rules: one message at a time, in order; length (8+) is last.
 * Used by vendor signup and change-password flows.
 */
export const NEW_PASSWORD_SPECIAL_RE =
  /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/;

export const NEW_PASSWORD_RULES_ORDERED = [
  { test: (v: string) => /[A-Z]/.test(v), message: "Use at least one capital letter." },
  { test: (v: string) => /[0-9]/.test(v), message: "Use at least one number." },
  {
    test: (v: string) => NEW_PASSWORD_SPECIAL_RE.test(v),
    message: "Use at least one special character.",
  },
  { test: (v: string) => v.length >= 8, message: "Use at least 8 characters." },
] as const;

export function firstNewPasswordStrengthMessage(value: string): string | null {
  if (!value) return null;
  for (const rule of NEW_PASSWORD_RULES_ORDERED) {
    if (!rule.test(value)) return rule.message;
  }
  return null;
}

export function validatePasswordStrength(
  value: string,
  options?: { emptyMessage?: string }
): true | string {
  const emptyMessage = options?.emptyMessage ?? "Password is required";
  if (!value) return emptyMessage;
  const msg = firstNewPasswordStrengthMessage(value);
  if (msg) return msg;
  return true;
}
