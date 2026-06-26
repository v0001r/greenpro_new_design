import axios from "axios";
import { extractApiMessageFromBody } from "@/lib/formatApiError";

/** Shown under the Name field when the API reports a duplicate standard name. */
export const STANDARD_NAME_DUPLICATE_FIELD_MESSAGE =
  "A standard with this name already exists.";

export class StandardDuplicateNameError extends Error {
  constructor(message?: string) {
    super((message ?? "").trim() || STANDARD_NAME_DUPLICATE_FIELD_MESSAGE);
    this.name = "StandardDuplicateNameError";
  }
}

export function isStandardDuplicateNameError(e: unknown): e is StandardDuplicateNameError {
  return e instanceof StandardDuplicateNameError;
}

/**
 * Detects duplicate-name (or unique-constraint) responses from standards create/update APIs.
 * Returns a string for inline field display, or null when the error should use the generic toast path.
 */
export function parseStandardDuplicateNameApiError(err: unknown): string | null {
  if (!axios.isAxiosError(err) || err.response == null) return null;

  const status = err.response.status;
  const raw = extractApiMessageFromBody(err.response.data).trim();
  const lower = raw.toLowerCase();

  const duplicatePhrase =
    /\balready\s+exists?\b/.test(lower) ||
    /\balready\s+in\s+use\b/.test(lower) ||
    /\balready\s+been\s+taken\b/.test(lower) ||
    /\bhas\s+already\s+been\s+taken\b/.test(lower) ||
    /\bduplicate\b/.test(lower) ||
    /\bnot\s+unique\b/.test(lower) ||
    /\bmust\s+be\s+unique\b/.test(lower) ||
    /\btaken\b/.test(lower);

  const nameOrStandard =
    /\bstandard\b/.test(lower) ||
    /\bname\b/.test(lower) ||
    /\btitle\b/.test(lower);

  const isDup =
    status === 409 ||
    /name\s+already\s+exists/.test(lower) ||
    /standard.*already\s+exists/.test(lower) ||
    (duplicatePhrase && nameOrStandard);

  if (!isDup) return null;

  if (raw && raw.length <= 200) return raw;
  return STANDARD_NAME_DUPLICATE_FIELD_MESSAGE;
}
