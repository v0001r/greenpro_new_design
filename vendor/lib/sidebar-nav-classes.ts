import { cn } from "@/lib/cn";

/** Reference palette — aligned with admin panel sidebar */
const GREEN_PRIMARY = "#15803D";

export const sidebarShell = "sidebar-glass";

export const sidebarHeader =
  "flex h-[52px] shrink-0 items-center gap-2.5 border-b border-black/[0.06] px-4";

export const sidebarLogoMark =
  "flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden";

export const sidebarLogoImage = "h-8 w-8 object-contain";

export const sidebarBrand =
  "text-base font-bold tracking-tight text-[#111827]";

export const sidebarNavRegion =
  "sidebar-scroll flex-1 space-y-0.5 overflow-y-auto px-2.5 py-4";

export const sidebarFooterRegion =
  "mt-auto shrink-0 space-y-0.5 border-t border-black/[0.06] p-3";

const navBase =
  "flex items-center gap-3 rounded-[12px] border border-transparent text-[15px] font-medium transition-colors duration-150";

export const sidebarNavItem = cn(
  navBase,
  "sidebar-nav-idle px-3 py-2 text-[#8E8E93]",
  "[&_svg]:text-[#8E8E93]"
);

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

export const sidebarNavItemDisabled = cn(
  navBase,
  "cursor-not-allowed px-3 py-2 text-[#8E8E93] opacity-50",
  "[&_svg]:text-[#8E8E93]"
);

export const sidebarNavItemCollapsedDisabled = cn(
  "flex h-10 w-10 cursor-not-allowed items-center justify-center rounded-xl border border-transparent text-[#8E8E93] opacity-50",
  "[&_svg]:text-[#8E8E93]"
);

export const sidebarNavChild = cn(
  "sidebar-nav-idle flex items-center gap-2 rounded-lg border border-transparent px-3 py-2 text-xs font-medium text-[#6B7280] transition-all duration-200",
  "[&_svg]:text-[#6B7280]"
);

export const sidebarNavChildActive = cn(
  "sidebar-nav-child-active relative rounded-lg px-3 py-2 font-semibold text-[#15803D]",
  "[&_svg]:text-[#15803D]"
);

export const sidebarNavChildDisabled = cn(
  "flex cursor-not-allowed items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#8E8E93] opacity-50",
  "[&_svg]:text-[#8E8E93]"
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
} as const;
