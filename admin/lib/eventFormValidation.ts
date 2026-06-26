/** Shared text limits for event fields */
export const EVENT_TEXT_FIELD_MIN = 3;
export const EVENT_TEXT_FIELD_MAX = 75;

/** Event title / name (add & edit drawer) — same max as location / contact short text. */
export const EVENT_NAME_MAX = EVENT_TEXT_FIELD_MAX;

/** Max file size for event cover image uploads (10 MB). */
export const EVENT_IMAGE_MAX_BYTES = 10 * 1024 * 1024;

/** Accept only real image uploads (MIME image/*, with extension fallback if type is empty). */
export function isLikelyImageFile(file: File): boolean {
  const t = (file.type || "").trim().toLowerCase();
  if (t.startsWith("image/")) return true;
  if (!t && /\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(file.name)) return true;
  return false;
}

export type EventFormErrors = {
  name?: string;
  location?: string;
  eventDate?: string;
  eventEndDate?: string;
  eventStartTime?: string;
  eventEndTime?: string;
  contactName?: string;
  contactDesignation?: string;
  contactEmail?: string;
  contactPhone?: string;
  image?: string;
};

export function normalizeEventNameKey(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

/** Collapses repeated spaces; use on controlled inputs so only one space can appear between words */
export function collapseSpaces(raw: string): string {
  return raw.replace(/\s+/g, " ");
}

export function clampEventNameInput(raw: string): string {
  return collapseSpaces(raw).slice(0, EVENT_NAME_MAX);
}

/** Person / designation: letters, apostrophes, hyphens within a word; single spaces between words */
export function filterLettersAndSpacesOnly(raw: string): string {
  const collapsed = collapseSpaces(raw);
  return collapsed.replace(/[^\p{L}\s'-]/gu, "").slice(0, EVENT_TEXT_FIELD_MAX);
}

export function isDigitsOnlyString(s: string): boolean {
  return /^\d+$/.test(s.trim());
}

/** Event title: must contain a letter; cannot be digits-only; allowed chars are letters, numbers, spaces, .'- */
export function isValidEventNameValue(trimmed: string): boolean {
  if (!trimmed || trimmed.length > EVENT_NAME_MAX) return false;
  if (isDigitsOnlyString(trimmed)) return false;
  if (!/\p{L}/u.test(trimmed)) return false;
  return /^[\p{L}\p{N}\s'.-]+$/u.test(trimmed);
}

export function isValidPersonLettersOnly(trimmed: string): boolean {
  if (!trimmed) return false;
  return /^[\p{L}]+(?:[-'][\p{L}]+)*(?: [\p{L}]+(?:[-'][\p{L}]+)*)*$/u.test(trimmed);
}

export function isValidEmailStrict(value: string): boolean {
  const t = value.trim();
  if (!t) return false;
  return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(t);
}

export function validateEventContactEmail(
  value: string,
  opts?: { showRequired?: boolean },
): string | undefined {
  const trimmed = String(value ?? "").trim();
  if (!trimmed) {
    return opts?.showRequired ? "Email is required." : undefined;
  }
  if (trimmed.length > 100) return "Email is too long.";
  if (trimmed.includes("..")) return "Enter a valid email address.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
    return "Enter a valid email address.";
  }

  const at = trimmed.indexOf("@");
  if (at <= 0 || at !== trimmed.lastIndexOf("@")) return "Enter a valid email address.";

  const localRaw = trimmed.slice(0, at);
  const domainRaw = trimmed.slice(at + 1).toLowerCase();
  // Do not use filter(Boolean) on split: trailing "." (e.g. name@host.com.) would be wrongly accepted.
  const localLabels = localRaw.split(".");
  const domainLabelsRaw = domainRaw.split(".");
  if (
    localLabels.some((seg) => seg === "") ||
    domainLabelsRaw.some((seg) => seg === "")
  ) {
    return "Email is invalid.";
  }

  const labels = domainLabelsRaw.map((s) => s.trim());
  if (labels.length < 2) return "Enter a valid email address.";
  if (
    labels.some(
      (label) =>
        !/^[a-z0-9-]+$/.test(label) ||
        label.startsWith("-") ||
        label.endsWith("-"),
    )
  ) {
    return "Enter a valid email address.";
  }

  const last = labels[labels.length - 1];
  const prev = labels[labels.length - 2];
  if (last.length < 2) return "Enter a valid email address.";
  if (last === prev) return "Enter a valid email address.";
  if (last !== "com" && last !== "co" && last !== "in") {
    return "Email domain must end with .com, .co, or .in only.";
  }

  const allowedCount = labels.filter((l) => l === "com" || l === "co" || l === "in").length;
  if (allowedCount !== 1) {
    return "Use only one of .com, .co, or .in in the email address (do not combine them).";
  }

  return undefined;
}

export type BuildEventFormErrorsArgs = {
  /** When true, apply required-field rules for empty values */
  submit: boolean;
  editName: string;
  editLocation: string;
  editEventDate: string;
  editEventEndDate: string;
  editStartTime: string;
  editEndTime: string;
  editContactName: string;
  editContactDesignation: string;
  editContactEmail: string;
  editContactPhone: string;
  events: ReadonlyArray<{ id: string; name: string }>;
  /** Current row id when editing — excluded from duplicate check */
  excludeEventId?: string;
  showContactEmailRequired?: boolean;
};

export function buildEventFormErrors(a: BuildEventFormErrorsArgs): EventFormErrors {
  const err: EventFormErrors = {};
  const submit = a.submit;

  const name = a.editName.trim();
  const location = a.editLocation.trim();
  const startDate = String(a.editEventDate ?? "").trim();
  const endDate = String(a.editEventEndDate ?? "").trim();
  const startTime = String(a.editStartTime ?? "").trim();
  const endTime = String(a.editEndTime ?? "").trim();
  const cName = a.editContactName.trim();
  const cDesig = a.editContactDesignation.trim();
  const cEmail = a.editContactEmail.trim();
  const cPhone = a.editContactPhone.trim();

  if (!name) {
    if (submit) err.name = "Event name is required.";
  } else if (name.length < EVENT_TEXT_FIELD_MIN) {
    err.name = `Minimum ${EVENT_TEXT_FIELD_MIN} characters are required.`;
  } else if (name.length > EVENT_NAME_MAX) {
    err.name = `Maximum ${EVENT_NAME_MAX} characters are allowed.`;
  } else if (!isValidEventNameValue(name)) {
    if (isDigitsOnlyString(name)) {
      err.name = "Event name cannot be numbers only.";
    } else if (!/\p{L}/u.test(name)) {
      err.name = "Include at least one letter in the event name.";
    } else {
      err.name = "Use only letters, numbers, and single spaces between words.";
    }
  } else if (
    a.events.some(
      (e) =>
        e.id !== a.excludeEventId &&
        normalizeEventNameKey(e.name) === normalizeEventNameKey(name)
    )
  ) {
    err.name = "An event with this name already exists.";
  }

  if (location && location.length < EVENT_TEXT_FIELD_MIN) {
    err.location = `Minimum ${EVENT_TEXT_FIELD_MIN} characters are required.`;
  } else if (location.length > EVENT_TEXT_FIELD_MAX) {
    err.location = `Maximum ${EVENT_TEXT_FIELD_MAX} characters are allowed.`;
  } else if (/\s{2,}/.test(a.editLocation)) {
    err.location = "Only one space is allowed at a time.";
  }

  if (!startDate && submit) {
    err.eventDate = "Event start date is required.";
  }
  if (!endDate && submit) {
    err.eventEndDate = "Event end date is required.";
  }
  if (startDate && endDate && endDate < startDate) {
    err.eventEndDate = "Event end date cannot be before the start date.";
  }

  if (startTime && endTime && startDate && endDate && startDate === endDate) {
    const parseSlot = (v: string): number | null => {
      const m = v.match(/^(\d{2}):(\d{2})\s*(AM|PM)$/i);
      if (!m) return null;
      const h12 = Number(m[1]);
      const mins = Number(m[2]);
      if (!Number.isFinite(h12) || !Number.isFinite(mins)) return null;
      if (h12 < 1 || h12 > 12 || mins < 0 || mins > 59) return null;
      const ampm = m[3].toUpperCase();
      const h24 = ampm === "PM" ? (h12 % 12) + 12 : h12 % 12;
      return h24 * 60 + mins;
    };
    const startMins = parseSlot(startTime);
    const endMins = parseSlot(endTime);
    if (startMins != null && endMins != null && endMins <= startMins) {
      err.eventEndTime = "End time must be greater than start time.";
    }
  }

  if (!cName) {
    if (submit) err.contactName = "Contact person name is required.";
  } else if (cName.length < EVENT_TEXT_FIELD_MIN) {
    err.contactName = `Minimum ${EVENT_TEXT_FIELD_MIN} characters are required.`;
  } else if (cName.length > EVENT_TEXT_FIELD_MAX) {
    err.contactName = `Maximum ${EVENT_TEXT_FIELD_MAX} characters are allowed.`;
  } else if (!isValidPersonLettersOnly(cName)) {
    err.contactName = "Use letters and single spaces between words only.";
  }

  if (cDesig && cDesig.length < EVENT_TEXT_FIELD_MIN) {
    err.contactDesignation = `Minimum ${EVENT_TEXT_FIELD_MIN} characters are required.`;
  } else if (cDesig.length > EVENT_TEXT_FIELD_MAX) {
    err.contactDesignation = `Maximum ${EVENT_TEXT_FIELD_MAX} characters are allowed.`;
  } else if (cDesig && !isValidPersonLettersOnly(cDesig)) {
    err.contactDesignation = "Use letters and single spaces between words only.";
  }

  const contactEmailError = validateEventContactEmail(cEmail, {
    showRequired: a.showContactEmailRequired ?? submit,
  });
  if (contactEmailError) err.contactEmail = contactEmailError;

  if (!cPhone) {
    if (submit) err.contactPhone = "Contact person phone is required.";
  } else if (!/^[6-9]/.test(cPhone)) {
    err.contactPhone = "Number must start with 6, 7, 8, or 9.";
  } else if (!/^\d{10}$/.test(cPhone)) {
    err.contactPhone = "Enter a valid 10-digit phone number.";
  }

  return err;
}
