/** Shared vendor copy when a tab/step has no filled fields and no saved content. */
export const FORM_AT_LEAST_ONE_FIELD_MESSAGE =
  'Please fill in at least one field in the form before continuing.';

/**
 * True only when the API message is about the whole form/section being empty.
 * Do not match partial-row errors (e.g. "measures column required") — those must pass through.
 */
export function isVendorEmptyFormApiMessage(message: unknown): boolean {
  const text = String(message ?? '').trim().toLowerCase();
  if (!text) return false;
  return (
    /at least one field/.test(text) ||
    /fill in at least one field/.test(text) ||
    /fill at least one field/.test(text) ||
    /please fill.*field.*before continuing/.test(text) ||
    /please fill at least one/.test(text) ||
    /kindly fill.*respective data/.test(text) ||
    /before proceeding.*next module/.test(text) ||
    /proceeding the next module/.test(text) ||
    /all fields are empty/.test(text) ||
    /no (data|fields?|content) (provided|filled|entered|submitted)/.test(text) ||
    /nothing to save/.test(text) ||
    /nothing was saved/.test(text)
  );
}

export function normalizeVendorEmptyFormApiMessage(
  message: unknown,
  fallback: string
): string {
  const text = String(message ?? '').trim();
  if (!text) return fallback;
  if (isVendorEmptyFormApiMessage(text)) {
    return FORM_AT_LEAST_ONE_FIELD_MESSAGE;
  }
  return text;
}
