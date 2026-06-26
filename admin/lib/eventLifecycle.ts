export type EventScheduleFields = {
  eventDate?: string;
  eventEndDate?: string;
  eventStartTime?: string;
  eventEndTime?: string;
};

/** Normalize API / form dates to YYYY-MM-DD. */
export function normalizeEventDateToIso(raw: unknown): string {
  const v = String(raw ?? "").trim();
  if (!v) return "";

  const iso = v.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso?.[1] && iso[2] && iso[3]) return `${iso[1]}-${iso[2]}-${iso[3]}`;

  const dmy = v.match(/^(\d{2})-(\d{2})-(\d{4})/);
  if (dmy?.[1] && dmy[2] && dmy[3]) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;

  if (v.includes("T")) {
    const d = new Date(v);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }

  return "";
}

export function parseEventTimeToMinutes(value: string): number | null {
  const m = String(value ?? "")
    .trim()
    .match(/^(\d{2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return null;
  const h12 = Number(m[1]);
  const mins = Number(m[2]);
  if (!Number.isFinite(h12) || !Number.isFinite(mins)) return null;
  if (h12 < 1 || h12 > 12 || mins < 0 || mins > 59) return null;
  const ampm = m[3].toUpperCase();
  const h24 = ampm === "PM" ? (h12 % 12) + 12 : h12 % 12;
  return h24 * 60 + mins;
}

/** Last moment the event is considered visible on the public website. */
export function getEventVisibilityEndAt(row: EventScheduleFields, now = new Date()): Date | null {
  void now;
  const endDateIso =
    normalizeEventDateToIso(row.eventEndDate) || normalizeEventDateToIso(row.eventDate);
  if (!endDateIso) return null;

  const [year, month, day] = endDateIso.split("-").map(Number);
  if (!year || !month || !day) return null;

  const endMinutes = parseEventTimeToMinutes(row.eventEndTime ?? "");
  if (endMinutes != null) {
    const hours = Math.floor(endMinutes / 60);
    const mins = endMinutes % 60;
    return new Date(year, month - 1, day, hours, mins, 59, 999);
  }

  return new Date(year, month - 1, day, 23, 59, 59, 999);
}

/** Events are hidden on the website after the end date (and end time when set) has passed. */
export function isEventVisibleOnWebsite(row: EventScheduleFields, now = new Date()): boolean {
  const endAt = getEventVisibilityEndAt(row, now);
  if (!endAt) return true;
  return now.getTime() <= endAt.getTime();
}

export function eventOccursOnIsoDate(row: EventScheduleFields, isoDate: string): boolean {
  const target = normalizeEventDateToIso(isoDate);
  if (!target) return false;

  const start = normalizeEventDateToIso(row.eventDate);
  const end = normalizeEventDateToIso(row.eventEndDate) || start;
  if (!start) return false;

  return target >= start && target <= end;
}

/** Append common API keys so the public site hides events after the end date. */
export function appendEventWebsiteStatusFields(
  fd: FormData,
  row: EventScheduleFields,
  now = new Date()
): void {
  const visible = isEventVisibleOnWebsite(row, now);
  fd.append("is_active", visible ? "1" : "0");
  fd.append("isActive", visible ? "true" : "false");
  fd.append("status", visible ? "active" : "inactive");
  fd.append("eventStatus", visible ? "1" : "0");
}

export function parseMongoObjectIdCreatedAtMs(id: string): number {
  const raw = String(id ?? "").trim();
  if (!/^[a-f0-9]{24}$/i.test(raw)) return 0;
  const seconds = Number.parseInt(raw.slice(0, 8), 16);
  return Number.isFinite(seconds) ? seconds * 1000 : 0;
}

export function parseEventCreatedAtMs(raw: unknown, id = ""): number {
  if (raw && typeof raw === "object") {
    const row = raw as Record<string, unknown>;
    const candidates = [
      row.createdAt,
      row.created_at,
      row.updatedAt,
      row.updated_at,
      row.insertedAt,
      row.dateCreated,
    ];
    for (const candidate of candidates) {
      const value = String(candidate ?? "").trim();
      if (!value) continue;
      const parsed = Date.parse(value);
      if (!Number.isNaN(parsed)) return parsed;
    }
  }

  return parseMongoObjectIdCreatedAtMs(id);
}

export function parseApiEventActiveFlag(raw: unknown): boolean | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const value = row.is_active ?? row.isActive ?? row.status ?? row.eventStatus;
  if (value === true || value === 1 || value === "1" || value === "active") return true;
  if (value === false || value === 0 || value === "0" || value === "inactive") return false;
  return null;
}
