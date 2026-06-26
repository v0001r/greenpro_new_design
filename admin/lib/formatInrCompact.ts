/** Compact INR for stat cards (e.g. ₹3.07L for 307000). */
export function formatInrCompact(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "—";
  if (amount >= 100_000) {
    const lakhs = amount / 100_000;
    const formatted = lakhs >= 10 ? lakhs.toFixed(1) : lakhs.toFixed(2);
    return `₹${formatted.replace(/\.?0+$/, "")}L`;
  }
  return `₹${amount.toLocaleString("en-IN")}`;
}
