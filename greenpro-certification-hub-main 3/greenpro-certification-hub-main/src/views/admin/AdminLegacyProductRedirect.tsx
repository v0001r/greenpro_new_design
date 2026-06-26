"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ADMIN_PRODUCTS_BASE } from "@/lib/admin-product-routes";

/** Redirect legacy /admin/urns and /admin/certified routes to Product module */
export function AdminLegacyProductRedirect({ defaultTab = "uncertified" }: { defaultTab?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (!params.get("tab")) {
      params.set("tab", defaultTab);
    }
    router.replace(`${ADMIN_PRODUCTS_BASE}?${params.toString()}`);
  }, [router, searchParams, defaultTab]);

  return null;
}
