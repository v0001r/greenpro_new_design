/** Marks portaled/nested filter dropdown layers so FiltersPopover outside-click logic ignores them. */
export const FILTERS_FLOATING_LAYER_ATTR = "data-filters-floating-layer";

export function isInsideFiltersFloatingLayer(target: Node): boolean {
  return target instanceof Element && Boolean(target.closest(`[${FILTERS_FLOATING_LAYER_ATTR}]`));
}
