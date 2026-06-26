"use client";

import { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { RenewalProvider } from "@/context/RenewalContext";
import RenewProcessShell from "@/components/renew-process/RenewProcessShell";

function RenewProcessLayoutInner({ children }: { children: React.ReactNode }) {
  const params = useParams();
  const searchParams = useSearchParams();
  const urnNo = decodeURIComponent(String(params?.urn ?? ""));
  const renewalCycleIdOverride = searchParams.get("renewalCycleId")?.trim() || undefined;

  return (
    <RenewalProvider urnNo={urnNo} renewalCycleIdOverride={renewalCycleIdOverride}>
      <RenewProcessShell>{children}</RenewProcessShell>
    </RenewalProvider>
  );
}

function RenewProcessLayoutFallback() {
  return (
    <div className="py-16 text-center text-sm text-gray-500">Loading renew process…</div>
  );
}

export default function AdminRenewProcessLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<RenewProcessLayoutFallback />}>
      <RenewProcessLayoutInner>{children}</RenewProcessLayoutInner>
    </Suspense>
  );
}
