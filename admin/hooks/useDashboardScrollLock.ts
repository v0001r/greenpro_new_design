"use client";

import { useEffect } from "react";

const DASHBOARD_MAIN_SCROLL_ID = "dashboard-main-scroll";

/**
 * Hides the page scrollbar while overlays (drawers/modals) are open.
 * The dashboard scrolls inside `#dashboard-main-scroll`, not `body`, so locking
 * only `body` leaves a second scrollbar visible.
 */
export function useDashboardScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked || typeof document === "undefined") return;

    const html = document.documentElement;
    const body = document.body;
    const main = document.getElementById(DASHBOARD_MAIN_SCROLL_ID);

    const prevHtml = html.style.overflow;
    const prevBody = body.style.overflow;
    const prevMain = main?.style.overflow ?? "";

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    if (main) main.style.overflow = "hidden";

    return () => {
      html.style.overflow = prevHtml;
      body.style.overflow = prevBody;
      if (main) main.style.overflow = prevMain;
    };
  }, [locked]);
}
