/** Dashboard-specific design tokens */

export const dashboardUi = {
  canvas: "bg-[#F2F2F7] min-h-full",
  hero:
    "relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#15803D] via-[#166534] to-[#14532D] text-white shadow-[0_8px_32px_rgba(21,128,61,0.25)]",
  heroPattern:
    "pointer-events-none absolute inset-0 opacity-[0.07] bg-[radial-gradient(circle_at_30%_20%,white_0%,transparent_50%),radial-gradient(circle_at_80%_80%,white_0%,transparent_40%)]",
  sectionCard:
    "rounded-[20px] border border-black/[0.04] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04),0_4px_20px_rgba(0,0,0,0.03)]",
  sectionNumber:
    "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#15803D]/10 text-[13px] font-bold text-[#15803D]",
  chartBlock:
    "rounded-[16px] border border-black/[0.05] bg-gradient-to-b from-white to-[#FAFAFA] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]",
  chartBlockTitle: "text-[14px] font-semibold text-[#1C1C1E]",
  filterTray:
    "flex flex-wrap items-center gap-2 rounded-xl border border-black/[0.06] bg-[#F9FAFB] p-2.5",
  navItem:
    "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-[#6B7280] transition-all duration-200 hover:bg-white hover:text-[#1C1C1E] hover:shadow-sm",
  navItemActive:
    "bg-white text-[#15803D] shadow-[0_1px_4px_rgba(0,0,0,0.06)] ring-1 ring-[#15803D]/15",
  navSidebar:
    "hidden w-52 shrink-0 lg:block",
  navSidebarInner: "sticky top-4 space-y-1 rounded-[20px] border border-black/[0.04] bg-white p-2 shadow-sm",
} as const;

export const SECTION_META: Record<
  string,
  { number: number; accent: string }
> = {
  overview: { number: 0, accent: "#15803D" },
  "product-categories": { number: 1, accent: "#15803D" },
  "online-products": { number: 2, accent: "#007AFF" },
  manufacturers: { number: 3, accent: "#30B0C7" },
  "certified-products": { number: 4, accent: "#15803D" },
  "expired-products": { number: 5, accent: "#FF9500" },
  "rejected-products": { number: 6, accent: "#FF3B30" },
  revenue: { number: 7, accent: "#AF52DE" },
};
