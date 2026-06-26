import { portalIos } from "@/lib/portalUiClasses";

/** Hub primary green */
export const VENDOR_BRAND_GREEN = "#15803D";
export const VENDOR_BRAND_GREEN_HOVER = "#166534";

const hubGreenFill = "bg-[#15803D] hover:bg-[#166534] text-white hover:text-white";

/** Toolbar / drawer primary — Add New, Save, confirm (primary). */
export const adminPrimaryButtonClassName = `${portalIos.btnPrimary} ${hubGreenFill}`;

export const adminToolbarAddButtonClassName = adminPrimaryButtonClassName;

/** Drawer secondary — Cancel */
export const adminSecondaryButtonClassName = portalIos.btnSecondary;

/** Toolbar outline — Excel, Export */
export const adminToolbarButtonClassName = portalIos.btnToolbar;

/** Filters toggle — slightly wider than generic toolbar buttons */
export const adminFilterButtonClassName = portalIos.btnFilter;

/** Toolbar outline — Export */
export const adminExportButtonClassName = portalIos.btnExport;

/** Filter / form footers — Apply, Save (green) */
export const adminApplyButtonClassName = portalIos.filtersDoneBtn;

/** Filter / form footers — Reset, Clear */
export const adminResetButtonClassName = portalIos.filtersResetBtn;

/** Filters control when filters are active */
export const filterButtonActiveClassName = `${portalIos.btnFilter} border-[#15803D]/25 bg-[#DCFCE7]/40 text-[#15803D]`;

/** Destructive confirm */
export const adminDangerButtonClassName = `${portalIos.btnPrimary} h-10 rounded-xl bg-[#FF3B30] hover:bg-[#E53935] text-white hover:text-white`;
