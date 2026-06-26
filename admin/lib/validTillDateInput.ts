/** Normalize API/list valid-till values to `yyyy-mm-dd` for `<input type="date">`. */
export function validTillToHtmlDateInput(val: string | undefined): string {
  if (val == null) return "";
  const raw = String(val).trim();
  if (!raw || raw === "-" || raw === "—") return "";

  const isoPrefix = raw.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoPrefix) return isoPrefix[1];

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;

  const dmyMatch = raw.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return "";

  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Display/export valid-till as `dd-mm-yyyy` without time (handles ISO timestamps). */
export function formatValidTillDisplay(val: string | undefined): string {
  const iso = validTillToHtmlDateInput(val);
  if (!iso) return "-";
  const [y, m, d] = iso.split("-");
  return `${d}-${m}-${y}`;
}

/** `YYYY-MM` for month/year filters and `<input type="month">`. */
export function validTillToMonthYear(val: string | undefined): string {
  const htmlDate = validTillToHtmlDateInput(val);
  return htmlDate ? htmlDate.slice(0, 7) : "";
}

/** Normalize filter/query values to `YYYY-MM` (accepts `MM-YYYY`, `YYYY-MM-DD`, etc.). */
export function normalizeValidTillMonthFilter(val: string | undefined): string {
  const raw = String(val ?? "").trim();
  if (!raw) return "";

  if (/^\d{4}-\d{2}$/.test(raw)) return raw;

  const monthYearMatch = raw.match(/^(\d{1,2})[-/](\d{4})$/);
  if (monthYearMatch) {
    const month = Number(monthYearMatch[1]);
    const year = Number(monthYearMatch[2]);
    if (month >= 1 && month <= 12 && year >= 1000 && year <= 9999) {
      return `${year}-${String(month).padStart(2, "0")}`;
    }
  }

  return validTillToMonthYear(raw);
}

export function splitValidTillMonthFilter(value: string | undefined): { year: string; month: string } {
  const normalized = normalizeValidTillMonthFilter(value);
  if (!normalized) return { year: "", month: "" };
  const [year, month] = normalized.split("-");
  return { year: year ?? "", month: month ?? "" };
}

export function joinValidTillMonthFilter(year: string, month: string): string {
  const y = String(year ?? "").trim();
  const m = String(month ?? "").trim();
  if (!y || !m) return "";
  return `${y}-${m}`;
}

/** Display value for the month/year picker trigger (`mm-yyyy`). */
export function formatValidTillMonthFilterDisplay(value: string | undefined): string {
  const { year, month } = splitValidTillMonthFilter(value);
  if (!year || !month) return "";
  return `${month}-${year}`;
}

export const VALID_TILL_MONTH_FILTER_PLACEHOLDER = "mm-yyyy";

export const VALID_TILL_MONTH_PICKER_MONTHS = [
  { value: "01", label: "Jan" },
  { value: "02", label: "Feb" },
  { value: "03", label: "Mar" },
  { value: "04", label: "Apr" },
  { value: "05", label: "May" },
  { value: "06", label: "Jun" },
  { value: "07", label: "Jul" },
  { value: "08", label: "Aug" },
  { value: "09", label: "Sep" },
  { value: "10", label: "Oct" },
  { value: "11", label: "Nov" },
  { value: "12", label: "Dec" },
] as const;

/** @deprecated Use VALID_TILL_MONTH_PICKER_MONTHS */
export const VALID_TILL_MONTH_FILTER_OPTIONS = VALID_TILL_MONTH_PICKER_MONTHS.map((item) => ({
  value: item.value,
  label: item.value,
}));

export function buildValidTillYearFilterOptions(
  centerYear: number = new Date().getFullYear(),
  span = 15
): Array<{ value: string; label: string }> {
  const start = centerYear - span;
  const end = centerYear + span;
  const years: Array<{ value: string; label: string }> = [];
  for (let year = end; year >= start; year -= 1) {
    years.push({ value: String(year), label: String(year) });
  }
  return years;
}
