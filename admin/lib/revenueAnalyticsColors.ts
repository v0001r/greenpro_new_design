/** Revenue type colors — aligned with dashboard emerald / blue / amber palette. */
export const REVENUE_TYPE_COLORS = {
  registration: "hsl(142, 72%, 29%)",
  certification: "hsl(217, 91%, 60%)",
  renewal: "hsl(38, 92%, 50%)",
  total: "hsl(220, 9%, 46%)",
} as const;

export function revenueColorForKey(key: string): string {
  const k = key.trim().toLowerCase();
  if (k.includes("registration") || k === "register") return REVENUE_TYPE_COLORS.registration;
  if (k.includes("certification") || k.includes("certify")) return REVENUE_TYPE_COLORS.certification;
  if (k.includes("renew")) return REVENUE_TYPE_COLORS.renewal;
  if (k.includes("total") || k === "all") return REVENUE_TYPE_COLORS.total;
  return REVENUE_TYPE_COLORS.certification;
}
