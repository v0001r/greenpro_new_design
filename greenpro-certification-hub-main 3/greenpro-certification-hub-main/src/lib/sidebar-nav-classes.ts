import { cn } from "@/lib/utils";

/** Reference palette — slightly stronger tints for visible interaction */
const GREEN_PRIMARY = "#15803D";
const GREEN_PRIMARY_HOVER = "#166534";
const GREEN_ACTIVE_BG = "#BBF7D0";
const TEXT_MUTED = "#6B7280";
const TEXT_DEFAULT = "#111827";

/** Glassmorphic sidebar shell */
export const sidebarShell = "sidebar-glass";

export const sidebarHeader =
  "flex h-[52px] shrink-0 items-center gap-2.5 border-b border-black/[0.06] px-4";

export const sidebarLogoMark =
  "flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#15803D] shadow-[0_2px_6px_rgba(21,128,61,0.35)] ring-1 ring-[#15803D]/20";

export const sidebarLogoImage = "h-6 w-6 object-contain";

export const sidebarBrand =
  "text-base font-bold font-heading tracking-tight text-[#111827]";

export const sidebarNavRegion =
  "flex-1 space-y-0.5 overflow-y-auto px-2.5 py-4";

export const sidebarFooterRegion =
  "mt-auto shrink-0 border-t border-black/[0.06] p-3";

const navBase =
  "flex items-center gap-3 rounded-[12px] border border-transparent text-[15px] font-medium transition-colors duration-150";

/** Inactive nav item — hover via .sidebar-nav-idle in CSS */
export const sidebarNavItem = cn(
  navBase,
  "sidebar-nav-idle px-3 py-2 text-[#8E8E93]",
  "[&_svg]:text-[#8E8E93]"
);

/** Active — subtle fill (iOS-style) */
export const sidebarNavItemActive = cn(
  navBase,
  "sidebar-nav-active px-3 py-2 font-semibold text-[#15803D]",
  "[&_svg]:text-[#15803D]"
);

export const sidebarNavItemCollapsed = cn(
  "sidebar-nav-idle flex h-10 w-10 items-center justify-center rounded-xl border border-transparent text-[#6B7280] transition-all duration-200",
  "[&_svg]:text-[#6B7280]"
);

export const sidebarNavItemCollapsedActive = cn(
  "sidebar-nav-active flex h-10 w-10 items-center justify-center rounded-xl font-semibold text-[#15803D]",
  "[&_svg]:text-[#15803D]"
);

export const sidebarNavChild = cn(
  "sidebar-nav-idle flex items-center gap-2 rounded-lg border border-transparent px-3 py-2 text-xs font-medium text-[#6B7280] transition-all duration-200",
  "[&_svg]:text-[#6B7280]"
);

export const sidebarNavChildActive = cn(
  "sidebar-nav-child-active relative rounded-lg px-3 py-2 font-semibold text-[#15803D]",
  "[&_svg]:text-[#15803D]"
);

export const sidebarLogout = cn(
  navBase,
  "sidebar-nav-idle w-full px-3.5 py-2.5 text-[#6B7280]",
  "hover:!text-[#111827] [&_svg]:text-[#6B7280]"
);

export const sidebarLogoutCollapsed = cn(
  sidebarNavItemCollapsed,
  "hover:!text-[#111827]"
);

export const sidebarColors = {
  primary: GREEN_PRIMARY,
  primaryHover: GREEN_PRIMARY_HOVER,
  activeBg: GREEN_ACTIVE_BG,
  textMuted: TEXT_MUTED,
  textDefault: TEXT_DEFAULT,
} as const;
