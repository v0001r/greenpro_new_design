"use client";

import { createContext, useContext } from "react";

type VendorLayoutContextValue = {
  collapsed: boolean;
  setCollapsed: (value: boolean | ((prev: boolean) => boolean)) => void;
  mobileOpen: boolean;
  setMobileOpen: (value: boolean | ((prev: boolean) => boolean)) => void;
};

export const VendorLayoutContext = createContext<VendorLayoutContextValue | null>(null);

export function useVendorLayout() {
  const ctx = useContext(VendorLayoutContext);
  if (!ctx) {
    throw new Error("useVendorLayout must be used within MainLayout");
  }
  return ctx;
}
