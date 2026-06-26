'use client';

import React, { createContext, useContext, useMemo, useState } from 'react';

type VendorNavGateContextValue = {
  /** When true, only Profile (skipNavLock) stays usable until cleared. */
  requireProfileShellLock: boolean;
  setRequireProfileShellLock: (v: boolean) => void;
};

const VendorNavGateContext = createContext<VendorNavGateContextValue | undefined>(undefined);

export function VendorNavGateProvider({ children }: { children: React.ReactNode }) {
  const [requireProfileShellLock, setRequireProfileShellLock] = useState(false);
  const value = useMemo(
    () => ({ requireProfileShellLock, setRequireProfileShellLock }),
    [requireProfileShellLock]
  );
  return <VendorNavGateContext.Provider value={value}>{children}</VendorNavGateContext.Provider>;
}

export function useVendorNavGate(): VendorNavGateContextValue {
  const ctx = useContext(VendorNavGateContext);
  if (!ctx) {
    throw new Error('useVendorNavGate must be used within VendorNavGateProvider');
  }
  return ctx;
}
