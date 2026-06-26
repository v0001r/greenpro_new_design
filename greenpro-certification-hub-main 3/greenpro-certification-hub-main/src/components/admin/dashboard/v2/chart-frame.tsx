"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function ChartFrame({
  height = 280,
  className,
  children,
}: {
  height?: number;
  className?: string;
  children: React.ReactNode;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        className={cn("w-full animate-pulse rounded-xl bg-gray-100", className)}
        style={{ height }}
      />
    );
  }

  return (
    <div className={cn("w-full min-w-0", className)} style={{ height }}>
      {children}
    </div>
  );
}
