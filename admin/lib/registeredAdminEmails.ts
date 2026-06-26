/**
 * Admin emails treated as "registered" for client-side checks when the API
 * returns generic errors (e.g. 401 Invalid credentials). Extend via
 * NEXT_PUBLIC_REGISTERED_ADMIN_EMAILS (comma-separated).
 */
export const REGISTERED_ADMIN_EMAILS = new Set(
  [
    "prabhasmiraki@gmail.com",
    ...(process.env.NEXT_PUBLIC_REGISTERED_ADMIN_EMAILS || "")
      .split(",")
      .map((v) => v.trim().toLowerCase())
      .filter(Boolean),
  ].map((v) => v.toLowerCase())
);

export function isRegisteredAdminEmail(email: string): boolean {
  return REGISTERED_ADMIN_EMAILS.has(email.trim().toLowerCase());
}
