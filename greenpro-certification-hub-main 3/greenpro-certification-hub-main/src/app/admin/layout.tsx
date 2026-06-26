import { Suspense } from "react";
import AdminLayout from "@/layouts/AdminLayout";

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F2F2F7]" />}>
      <AdminLayout>{children}</AdminLayout>
    </Suspense>
  );
}
