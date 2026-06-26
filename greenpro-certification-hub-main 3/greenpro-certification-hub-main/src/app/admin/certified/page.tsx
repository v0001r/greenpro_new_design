"use client";

import { Suspense } from "react";
import { AdminLegacyProductRedirect } from "@/views/admin/AdminLegacyProductRedirect";

export default function AdminCertifiedRedirectPage() {
  return (
    <Suspense fallback={null}>
      <AdminLegacyProductRedirect defaultTab="certified" />
    </Suspense>
  );
}
