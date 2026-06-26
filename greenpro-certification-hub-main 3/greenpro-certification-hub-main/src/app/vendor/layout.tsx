import { Suspense } from "react";
import VendorLayout from "@/layouts/VendorLayout";

export default function VendorRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F2F2F7]" />}>
      <VendorLayout>{children}</VendorLayout>
    </Suspense>
  );
}
