function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

const MONTH_NAMES: Record<string, number> = {
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12,
};

/** Calendar date in dd-mm-yyyy. Returns "" if unparseable. */
export function formatDateDdMmYyyy(
  input: string | number | Date | null | undefined
): string {
  if (input == null || input === "") return "";

  const v = String(input).trim();
  if (!v || v === "—") return "";

  if (/^\d{2}-\d{2}-\d{4}$/.test(v)) return v;

  const ymd = v.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (ymd) {
    return `${ymd[3]}-${ymd[2]}-${ymd[1]}`;
  }

  const longMatch = v.match(/^\s*(\d{1,2})\s+([A-Za-z]+),\s+(\d{4})\s*$/);
  if (longMatch) {
    const day = Number(longMatch[1]);
    const month = MONTH_NAMES[longMatch[2].toLowerCase()];
    const year = Number(longMatch[3]);
    if (month && Number.isFinite(day) && Number.isFinite(year)) {
      return `${pad2(day)}-${pad2(month)}-${year}`;
    }
  }

  const d =
    input instanceof Date
      ? input
      : typeof input === "number" && Number.isFinite(input)
        ? new Date(input)
        : new Date(v);
  if (Number.isNaN(d.getTime())) return "";

  return `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()}`;
}

/** Payment Created On display: dd-mm-yyyy or em dash when unknown. */
export function formatPaymentCreatedOn(raw: unknown): string {
  const formatted = formatDateDdMmYyyy(raw == null ? "" : String(raw));
  return formatted || "—";
}
