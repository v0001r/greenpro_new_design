"use client";

import { Suspense } from "react";
import { AdminLegacyProductRedirect } from "@/views/admin/AdminLegacyProductRedirect";

export default function AdminUrnsRedirectPage() {
  return (
    <Suspense fallback={null}>
      <AdminLegacyProductRedirect />
    </Suspense>
  );
}
