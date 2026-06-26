'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { getVendorFormBusyDepth, subscribeVendorFormBusy } from '@/lib/vendorFormBusyStore';

const VendorFormBusyContext = React.createContext(false);

const VENDOR_FORM_BUSY_BODY_CLASS = 'vendor-form-busy';

export function VendorFormBusyProvider({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = React.useState(false);
  const depth = React.useSyncExternalStore(
    subscribeVendorFormBusy,
    getVendorFormBusyDepth,
    () => 0
  );
  const isBusy = depth > 0;

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (!isBusy) return;
    document.documentElement.setAttribute('inert', '');
    document.body.classList.add(VENDOR_FORM_BUSY_BODY_CLASS);
    const previousCursor = document.body.style.cursor;
    document.body.style.cursor = 'wait';
    return () => {
      document.documentElement.removeAttribute('inert');
      document.body.classList.remove(VENDOR_FORM_BUSY_BODY_CLASS);
      document.body.style.cursor = previousCursor;
    };
  }, [isBusy]);

  return (
    <VendorFormBusyContext.Provider value={isBusy}>
      {children}
      {mounted && isBusy
        ? createPortal(
            <div
              className="fixed inset-0 z-[200] cursor-wait"
              aria-hidden="true"
              data-testid="vendor-form-busy-overlay"
            />,
            document.body
          )
        : null}
    </VendorFormBusyContext.Provider>
  );
}

/** True while any vendor mutation or wrapped action is in flight. */
export function useVendorFormBusy(): boolean {
  return React.useContext(VendorFormBusyContext);
}
