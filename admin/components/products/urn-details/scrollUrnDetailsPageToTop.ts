/** Scroll the dashboard content pane (not `window`) after URN section tab changes. */
export function scrollUrnDetailsPageToTop(behavior: ScrollBehavior = "smooth") {
  document.getElementById("dashboard-main-scroll")?.scrollTo({ top: 0, left: 0, behavior });
}
