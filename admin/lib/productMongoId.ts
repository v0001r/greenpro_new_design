/** MongoDB ObjectId helpers for admin EOI product mutations. */

const MONGO_OBJECT_ID_RE = /^[a-fA-F0-9]{24}$/;

export function isValidMongoObjectId(value: string | null | undefined): boolean {
  if (!value) return false;
  return MONGO_OBJECT_ID_RE.test(value.trim());
}

/** Read a 24-char hex product id from list/detail API rows — never use synthetic `eoi-*` keys. */
export function readMongoProductIdFromApiRow(raw: Record<string, unknown>): string {
  for (const key of ["_id", "productId", "product_id", "id"]) {
    const value = raw[key];
    if (value == null) continue;
    const text = String(value).trim();
    if (isValidMongoObjectId(text)) return text;
  }
  return "";
}

/** Mongo `_id` or numeric `productId` for admin PATCH bodies that accept either. */
export function readProductIdForAdminMutation(raw: Record<string, unknown>): string {
  const mongo = readMongoProductIdFromApiRow(raw);
  if (mongo) return mongo;
  for (const key of ["productId", "product_id"]) {
    const value = raw[key];
    if (value == null) continue;
    if (typeof value === "number" && Number.isFinite(value)) return String(Math.trunc(value));
    const text = String(value).trim();
    if (text) return text;
  }
  return "";
}
