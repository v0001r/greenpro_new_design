/** Shared motion tokens — prefer CSS classes in index.css for list/table UI */

export const MOTION_EASE = [0.4, 0, 0.2, 1] as const;

export const motionFast = {
  duration: 0.18,
  ease: MOTION_EASE,
} as const;

export const motionMedium = {
  duration: 0.22,
  ease: MOTION_EASE,
} as const;

/** CSS class names (defined in index.css) */
export const motionClass = {
  fadeIn: "motion-fade-in",
  collapse: "collapse-panel",
  collapseInner: "collapse-panel-inner",
  collapseOpen: "is-open",
  hoverLift: "hover-lift",
  pressable: "pressable",
  chevron: "chevron-rotate",
  chevronOpen: "is-open",
} as const;
