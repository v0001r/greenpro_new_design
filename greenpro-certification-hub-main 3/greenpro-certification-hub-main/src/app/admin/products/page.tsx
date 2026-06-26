"use client";

import { Suspense } from "react";
import AdminProducts from "@/views/admin/AdminProducts";

export default function AdminProductsPage() {
  return (
    <Suspense fallback={null}>
      <AdminProducts />
    </Suspense>
  );
}
