const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

/** Parse DD-MM-YYYY or YYYY-MM-DD */
export function parseDomainDate(value: string): Date {
  if (value.includes("-") && value.length === 10) {
    const parts = value.split("-");
    if (parts[0].length === 4) {
      const [y, m, d] = parts.map(Number);
      return new Date(y, m - 1, d);
    }
    const [d, m, y] = parts.map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(value);
}

export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(date: Date): string {
  return MONTHS[date.getMonth()];
}

export function parseAmount(amount: string): number {
  return Number(amount.replace(/[₹,\s]/g, "")) || 0;
}

export function formatInr(n: number): string {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

export function pctChange(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

export function groupCountByMonth<T>(
  items: T[],
  getDate: (item: T) => Date
): { key: string; label: string; count: number }[] {
  const map = new Map<string, { label: string; count: number }>();
  for (const item of items) {
    const d = getDate(item);
    const key = monthKey(d);
    const existing = map.get(key);
    if (existing) existing.count += 1;
    else map.set(key, { label: monthLabel(d), count: 1 });
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, v]) => ({ key, ...v }));
}

export function groupSumByMonth<T>(
  items: T[],
  getDate: (item: T) => Date,
  getValue: (item: T) => number
): { key: string; label: string; total: number }[] {
  const map = new Map<string, { label: string; total: number }>();
  for (const item of items) {
    const d = getDate(item);
    const key = monthKey(d);
    const val = getValue(item);
    const existing = map.get(key);
    if (existing) existing.total += val;
    else map.set(key, { label: monthLabel(d), total: val });
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, v]) => ({ key, ...v }));
}

export function runningSparkline(values: number[], points = 8): number[] {
  if (values.length === 0) return Array(points).fill(0);
  if (values.length >= points) return values.slice(-points);
  const pad = Array(points - values.length).fill(values[0] ?? 0);
  return [...pad, ...values];
}

export function countBy<T>(items: T[], getKey: (item: T) => string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const item of items) {
    const k = getKey(item);
    out[k] = (out[k] ?? 0) + 1;
  }
  return out;
}

export const REJECTION_COLORS = ["#E74C3C", "#E67E22", "#F39C12", "#95A5A6", "#BDC3C7"];
