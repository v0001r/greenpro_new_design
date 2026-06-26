const INVALID_FIELD_ORDER = [
  "#tm-name",
  "#tm-email",
  "#tm-mobile",
  "#tm-image-area",
  "#tm-sectors",
  "#tm-facebook",
  "#tm-twitter",
  "#tm-linkedin",
  "#tm-role",
  "#banner-sequence-number",
  "#banner-heading",
  "#banner-image-area",
  "#banner-description",
  "#article-title",
  "#article-date",
  "#article-url",
  "#article-image-area",
  "#article-pdf-area",
  "#article-description",
  "#evt-name",
  "#evt-date",
  "#evt-image-area",
  "#evt-contact-name",
  "#evt-contact-designation",
  "#evt-contact-email",
  "#evt-contact-phone",
  "#standard-resource-type",
  "#standard-sectors",
  "#standard-name",
  "#standard-file",
  "#sector-name",
  "#sector-description",
  "#edit-sector-name",
  "#edit-sector-description",
] as const;

/** Scroll to the first field with a validation error (in DOM order). */
export function scrollToFirstFormError(
  root: HTMLElement | null | undefined,
  fields: ReadonlyArray<{ hasError: boolean; selector: string }>,
  opts?: { behavior?: ScrollBehavior; block?: ScrollLogicalPosition }
) {
  if (!root) return;
  setTimeout(() => {
    for (const field of fields) {
      if (!field.hasError) continue;
      const el = root.querySelector<HTMLElement>(field.selector);
      if (!el) continue;
      try {
        el.scrollIntoView({
          behavior: opts?.behavior ?? "smooth",
          block: opts?.block ?? "center",
        });
      } catch {
        // ignore
      }
      const focusable =
        el instanceof HTMLInputElement ||
        el instanceof HTMLButtonElement ||
        el instanceof HTMLTextAreaElement ||
        el instanceof HTMLSelectElement
          ? el
          : el.querySelector<HTMLElement>(
              "input:not([type='hidden']),button,textarea,select,[tabindex]:not([tabindex='-1'])"
            );
      try {
        focusable?.focus({ preventScroll: true });
      } catch {
        // ignore
      }
      return;
    }
  }, 0);
}

export function scrollToFirstInvalidField(
  root: HTMLElement | null | undefined,
  opts?: { behavior?: ScrollBehavior; block?: ScrollLogicalPosition }
) {
  if (!root) return;
  // Wait for React to paint error states (drawer + validation messages).
  setTimeout(() => {
    let el: HTMLElement | null = null;
    for (const sel of INVALID_FIELD_ORDER) {
      const candidate = root.querySelector<HTMLElement>(sel);
      if (candidate?.getAttribute("aria-invalid") === "true") {
        el = candidate;
        break;
      }
    }
    if (!el) {
      el = root.querySelector<HTMLElement>('[aria-invalid="true"]');
    }
    if (!el) return;
    try {
      el.scrollIntoView({
        behavior: opts?.behavior ?? "smooth",
        block: opts?.block ?? "center",
      });
    } catch {
      // ignore
    }
    try {
      el.focus?.();
    } catch {
      // ignore
    }
  }, 0);
}

