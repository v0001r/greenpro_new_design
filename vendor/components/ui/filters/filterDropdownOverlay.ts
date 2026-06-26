/** Portaled select menus inside filter popovers use this marker so outside-click handlers ignore them. */
export const FILTER_DROPDOWN_MENU_ATTR = "data-filter-dropdown-menu";

export function isFilterDropdownOverlayTarget(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest(`[${FILTER_DROPDOWN_MENU_ATTR}]`));
}
