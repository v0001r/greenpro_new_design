"use client";

import AdminStatusProductsListPage from "@/components/products/AdminStatusProductsListPage";

export default function ExpiredProductsPage() {
  return (
    <AdminStatusProductsListPage
      title="Expired Products"
      breadcrumbLabel="Expired"
      apiStatus={[4]}
      urnDetailsSegment="expired"
      loadErrorMessage="Failed to load expired products"
    />
  );
}
