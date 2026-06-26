"use client";

import { useEffect, useState } from "react";
import {
  isAdminActionClickTarget,
  isAdminActionLocked,
  isAdminFilePickerInteraction,
  runAdminAction,
  scheduleAdminClickActionLockRelease,
  subscribeAdminActionLock,
} from "@/lib/adminActionLock";

export function useAdminActionLock() {
  const [locked, setLocked] = useState(() => isAdminActionLocked());

  useEffect(() => subscribeAdminActionLock(() => setLocked(isAdminActionLocked())), []);

  return { isLocked: locked, runAdminAction };
}

export function AdminActionLockProvider({ children }: { children: React.ReactNode }) {
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    return subscribeAdminActionLock(() => {
      setLocked(isAdminActionLocked());
    });
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (locked) {
      document.body.setAttribute("data-admin-action-locked", "true");
    } else {
      document.body.removeAttribute("data-admin-action-locked");
    }
    return () => {
      document.body.removeAttribute("data-admin-action-locked");
    };
  }, [locked]);

  useEffect(() => {
    if (typeof document === "undefined") return;

  const blockWhenLocked = (event: Event) => {
      if (!isAdminActionLocked()) return;
      if (isAdminFilePickerInteraction(event.target)) return;
      if (event.target instanceof Element && event.target.closest("[data-admin-lock-exempt]")) {
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
    };

    const onAction = (event: Event) => {
      if (isAdminFilePickerInteraction(event.target)) return;
      if (!isAdminActionClickTarget(event.target)) return;
      if (isAdminActionLocked()) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      // Submit buttons fire `click` then `submit`. Locking on click blocks the submit event
      // (see blockWhenLocked), so defer until the form's submit handler runs.
      if (event.type === "click") {
        const el = event.target instanceof Element ? event.target : null;
        if (el?.closest('button[type="submit"], input[type="submit"], input[type="image"]')) {
          return;
        }
        // Upload buttons call `input[type=file].click()` in their handler; defer the lock
        // until that handler runs so the native file picker is not blocked.
        setTimeout(() => scheduleAdminClickActionLockRelease(), 0);
        return;
      }
      scheduleAdminClickActionLockRelease();
    };

    document.addEventListener("click", blockWhenLocked, true);
    document.addEventListener("click", onAction, true);
    document.addEventListener("submit", blockWhenLocked, true);
    document.addEventListener("submit", onAction, true);

    return () => {
      document.removeEventListener("click", blockWhenLocked, true);
      document.removeEventListener("click", onAction, true);
      document.removeEventListener("submit", blockWhenLocked, true);
      document.removeEventListener("submit", onAction, true);
    };
  }, []);

  return (
    <>
      {children}
      {locked ? (
        <div
          className="pointer-events-none fixed inset-0 z-[200] cursor-wait bg-transparent"
          aria-hidden
          data-admin-action-lock-overlay
        />
      ) : null}
    </>
  );
}
