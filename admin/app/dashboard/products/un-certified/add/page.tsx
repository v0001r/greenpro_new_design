"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Standalone "Add URN" is deprecated — add products from URN details instead. */
export default function DeprecatedUnCertifiedAddPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/dashboard/products/un-certified");
  }, [router]);

  return null;
}
