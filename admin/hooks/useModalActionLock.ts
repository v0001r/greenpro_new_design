"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Prevents double-submit on modal confirm/cancel buttons until the handler finishes.
 * Merges with an optional external busy flag (e.g. parent `isLoading` state).
 */
export function useModalActionLock(open: boolean, externalBusy = false) {
  const [actionPending, setActionPending] = useState(false);
  const inFlightRef = useRef(false);
  const busy = externalBusy || actionPending;

  useEffect(() => {
    if (!open) {
      inFlightRef.current = false;
      setActionPending(false);
    }
  }, [open]);

  const runLocked = useCallback(
    async (action: () => void | Promise<void>) => {
      if (externalBusy || inFlightRef.current) return;
      inFlightRef.current = true;
      setActionPending(true);
      try {
        await Promise.resolve(action());
      } finally {
        inFlightRef.current = false;
        setActionPending(false);
      }
    },
    [externalBusy]
  );

  return { busy, runLocked };
}
