"use client";

import { createContext, useContext, useMemo } from "react";
import { buildDashboardSnapshot } from "@/lib/domain-data";

type DashboardSnapshot = ReturnType<typeof buildDashboardSnapshot>;

const DashboardDataContext = createContext<DashboardSnapshot | null>(null);

export function DashboardDataProvider({ children }: { children: React.ReactNode }) {
  const data = useMemo(() => buildDashboardSnapshot(), []);
  return <DashboardDataContext.Provider value={data}>{children}</DashboardDataContext.Provider>;
}

export function useDashboardData() {
  const ctx = useContext(DashboardDataContext);
  if (!ctx) {
    throw new Error("useDashboardData must be used within DashboardDataProvider");
  }
  return ctx;
}
