/** iOS-inspired portal UI tokens — shared across admin/vendor surfaces */

export const portalIos = {
  /** System grouped background */
  canvas: "bg-[#F2F2F7]",
  /** Primary label */
  label: "text-[#1C1C1E]",
  /** Secondary label (iOS system gray) */
  secondary: "text-[#8E8E93]",
  /** Tertiary / separators */
  separator: "border-black/[0.06]",
  /** Elevated card surface */
  card: "rounded-[20px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.04]",
  /** Inset grouped block (Settings-style) */
  insetGroup: "rounded-[14px] bg-white overflow-hidden ring-1 ring-black/[0.04]",
  /** Filled control background */
  fill: "bg-[#E5E5EA]",
  /** Subtle control background */
  fillMuted: "bg-[#F2F2F7]",
  /** Large navigation title */
  largeTitle: "text-[22px] font-semibold tracking-tight text-[#1C1C1E] leading-tight",
  /** Section footnote */
  footnote: "text-[13px] text-[#8E8E93]",
  /** Compact stat label */
  statLabel: "text-[13px] font-medium text-[#8E8E93]",
  /** Primary action pill */
  btnPrimary:
    "h-9 rounded-xl px-4 text-[15px] font-semibold shadow-none transition-[opacity,transform] duration-150 active:scale-[0.98]",
  /** Secondary action */
  btnSecondary:
    "h-9 rounded-xl border-0 bg-[#E5E5EA] px-4 text-[15px] font-medium text-[#1C1C1E] shadow-none transition-[background-color,transform] duration-150 hover:bg-[#D1D1D6] active:scale-[0.98]",
  /** Toolbar filter/export — no grouped grey tray */
  btnToolbar:
    "h-9 rounded-xl border border-black/[0.06] bg-white px-3.5 text-[14px] font-medium text-[#1C1C1E] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-[background-color,transform,border-color] duration-150 hover:border-black/[0.08] hover:bg-[#FAFAFA] active:scale-[0.98]",
  /** Always-visible listing search field */
  searchField:
    "h-10 w-full min-w-[12rem] rounded-xl border border-black/[0.1] bg-white pl-9 pr-3 text-[15px] text-[#1C1C1E] shadow-[0_1px_2px_rgba(0,0,0,0.04)] placeholder:text-[#8E8E93] transition-[border-color,box-shadow] duration-150 focus-visible:border-[#15803D]/50 focus-visible:ring-2 focus-visible:ring-[#15803D]/20 focus-visible:ring-offset-0",
  /** Icon-only filter control */
  btnFilterIcon:
    "h-9 w-9 shrink-0 rounded-xl border border-black/[0.06] bg-white p-0 text-[#8E8E93] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-[background-color,transform,border-color] duration-150 hover:border-black/[0.08] hover:bg-[#FAFAFA] active:scale-[0.98]",
  /** Filters panel shell */
  filtersShell: "flex flex-col overflow-hidden rounded-[inherit] bg-[#FAFAFA]",
  filtersHeader: "text-[17px] font-semibold tracking-tight text-[#1C1C1E]",
  filtersHeaderBar:
    "relative flex shrink-0 items-center justify-between gap-3 border-b border-[#15803D]/10 bg-gradient-to-r from-[#F0FDF4] to-white px-4 py-3.5",
  filtersBody: "min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#FAFAFA]",
  filterSectionCard:
    "rounded-2xl border border-black/[0.05] bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)]",
  filterSectionDot: "h-2 w-2 shrink-0 rounded-full bg-[#15803D]",
  filterSectionTitle: "text-[13px] font-semibold text-[#1C1C1E]",
  filterFieldLabel: "text-[12px] font-medium uppercase tracking-wide text-[#8E8E93]",
  filterChip:
    "inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-3 py-1.5 text-[13px] font-medium text-[#374151] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all hover:border-[#15803D]/25 hover:bg-[#F9FAFB] active:scale-[0.98]",
  filterChipActive:
    "border-[#15803D] bg-[#15803D] text-white shadow-[0_2px_8px_rgba(21,128,61,0.25)] hover:border-[#166534] hover:bg-[#166534]",
  filterActiveChip:
    "inline-flex items-center gap-1.5 rounded-full border border-[#15803D]/20 bg-white px-2.5 py-1 text-[12px] text-[#15803D] shadow-sm transition-colors hover:bg-[#DCFCE7]/50",
  filterSelectTrigger:
    "h-10 w-full rounded-xl border border-black/[0.08] bg-white px-3 text-[14px] font-medium text-[#1C1C1E] transition-[border-color,background-color] focus:ring-2 focus:ring-[#15803D]/20 focus:ring-offset-0",
  filtersFooter:
    "flex shrink-0 items-center gap-2 border-t border-black/[0.06] bg-white px-4 py-3",
  filtersDoneBtn:
    "h-10 flex-1 rounded-xl bg-[#15803D] text-[14px] font-semibold text-white shadow-[0_2px_8px_rgba(21,128,61,0.2)] transition-all hover:bg-[#166534] active:scale-[0.98]",
  filtersResetBtn:
    "h-10 shrink-0 rounded-xl border border-black/[0.08] bg-white px-4 text-[14px] font-medium text-[#6B7280] transition-colors hover:bg-[#F9FAFB] hover:text-[#1C1C1E]",
  inlineFiltersBar:
    "sticky top-0 z-20 border-y border-black/[0.06] bg-[#F9FAFB]/95 backdrop-blur-sm",
  inlineFiltersInner: "px-5 py-3",
  inlineFilterRow: "flex flex-wrap items-center gap-x-1 gap-y-3",
  inlineFilterDivider: "mx-2 hidden h-8 w-px shrink-0 bg-black/[0.08] sm:block",
  inlineFilterGroup:
    "flex shrink-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2.5",
  inlineFilterGroupActive: "",
  inlineFilterLabel:
    "shrink-0 text-[12px] font-medium text-[#6B7280] sm:min-w-[4.5rem]",
  inlineFilterLabelActive: "text-[#15803D] font-semibold",
  inlineFilterTrack:
    "inline-flex rounded-lg bg-[#E8EAED]/80 p-0.5 ring-1 ring-black/[0.04]",
  inlineFilterTrigger:
    "inline-flex h-8 min-w-[7.5rem] max-w-[11rem] items-center justify-between gap-2 rounded-lg border border-black/[0.08] bg-white px-2.5 text-[13px] font-medium text-[#374151] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all duration-150 hover:border-[#15803D]/30 hover:shadow-[0_0_0_3px_rgba(21,128,61,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]/25",
  inlineFilterTriggerActive:
    "border-[#15803D]/35 bg-[#F0FDF4] text-[#15803D] shadow-[0_0_0_3px_rgba(21,128,61,0.1)]",
  inlineFilterChip:
    "relative inline-flex h-7 items-center rounded-md px-2.5 text-[12px] font-medium text-[#4B5563] transition-all duration-150 hover:text-[#111827]",
  inlineFilterChipActive:
    "bg-white text-[#15803D] shadow-[0_1px_3px_rgba(0,0,0,0.08)] ring-1 ring-black/[0.06]",
  inlineFilterMoreBtn:
    "h-8 shrink-0 rounded-lg border border-dashed border-black/[0.12] bg-white px-3 text-[12px] font-medium text-[#6B7280] transition-all hover:border-[#15803D]/30 hover:bg-[#F0FDF4]/50 hover:text-[#15803D]",
  inlineFilterMoreBtnOpen:
    "border-solid border-[#15803D]/25 bg-[#F0FDF4] text-[#15803D]",
  inlineFilterClearBtn:
    "h-8 shrink-0 rounded-lg px-2.5 text-[12px] font-medium text-[#6B7280] transition-colors hover:bg-white hover:text-[#111827]",
  inlineActiveChip:
    "inline-flex h-7 items-center gap-1 rounded-md border border-[#15803D]/20 bg-white pl-2 pr-1.5 text-[11px] font-medium text-[#15803D] shadow-sm transition-colors hover:bg-[#F0FDF4]",
  inlineAdvancedPanel:
    "border-t border-black/[0.05] bg-white/60 px-5 py-3",
  /** Roles — pill, glassy iOS control */
  btnRoles:
    "h-9 rounded-full border border-black/[0.06] bg-white/90 px-4 text-[14px] font-semibold text-[#1C1C1E] shadow-[0_1px_3px_rgba(0,0,0,0.05)] backdrop-blur-sm transition-[background-color,transform,box-shadow] duration-200 hover:bg-white hover:shadow-[0_2px_8px_rgba(0,0,0,0.06)] active:scale-[0.97]",
  /** Permission matrix outer surface (white-first, not grey grouped) */
  permissionMatrixSurface:
    "rounded-[20px] border border-black/[0.06] bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)]",
  /** Module card in roles permission matrix */
  permissionModuleCard:
    "rounded-[16px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05),0_6px_20px_-6px_rgba(0,0,0,0.1)] ring-1 ring-black/[0.05] transition-shadow duration-200 hover:shadow-[0_2px_4px_rgba(0,0,0,0.06),0_10px_28px_-8px_rgba(0,0,0,0.12)]",
  /** Nested dashboard permission tile */
  permissionItemCard:
    "rounded-[14px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04),0_4px_12px_-4px_rgba(0,0,0,0.08)] ring-1 ring-black/[0.05]",
} as const;
