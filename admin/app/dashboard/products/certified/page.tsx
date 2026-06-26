"use client";

import { useEffect } from "react";
import AdminStatusProductsListPage from "@/components/products/AdminStatusProductsListPage";
import { consumeFlashToast } from "@/lib/flashToast";

export default function CertifiedProductsPage() {
  useEffect(() => {
    consumeFlashToast();
  }, []);

  return (
    <AdminStatusProductsListPage
      title="Certified Products"
      breadcrumbLabel="Certified"
      apiStatus={[2]}
      urnDetailsSegment="certified"
      loadErrorMessage="Failed to load certified products"
      searchPlaceholder="Search URN, EOI, or product name"
    />
  );
}
