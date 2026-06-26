/** Indian Rupee display for dashboard revenue (e.g. ₹1,20,000). */
export function formatInrCurrency(amount: number): string {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "₹0";
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

/** Compact labels for chart tooltips (e.g. ₹3.2L, ₹90K). */
export function formatInrCompact(amount: number): string {
  const n = Number(amount);
  if (!Number.isFinite(n) || n === 0) return "₹0";
  const abs = Math.abs(n);
  if (abs >= 100_000) {
    const lakhs = n / 100_000;
    const rounded = Math.abs(lakhs) >= 10 ? lakhs.toFixed(0) : lakhs.toFixed(1);
    return `₹${rounded}L`;
  }
  if (abs >= 1_000) {
    const thousands = n / 1_000;
    const rounded = Math.abs(thousands) >= 10 ? thousands.toFixed(0) : thousands.toFixed(1);
    return `₹${rounded}K`;
  }
  return formatInrCurrency(n);
}
