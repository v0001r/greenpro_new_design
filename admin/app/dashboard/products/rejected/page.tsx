"use client";

import AdminStatusProductsListPage from "@/components/products/AdminStatusProductsListPage";

export default function RejectedProductsPage() {
  return (
    <AdminStatusProductsListPage
      title="Rejected Products"
      breadcrumbLabel="Rejected"
      apiStatus={[3]}
      urnDetailsSegment="rejected"
      loadErrorMessage="Failed to load rejected products"
    />
  );
}
