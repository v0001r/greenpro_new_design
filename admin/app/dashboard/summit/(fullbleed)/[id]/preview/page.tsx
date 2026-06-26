"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import { adminPath } from "@/lib/adminBasePath";

/** Legacy route — redirect to the same standalone public preview used by list View. */
export default function SummitPreviewPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";

  useEffect(() => {
    if (!id) return;
    window.location.replace(adminPath(`/summit-preview/${id}`));
  }, [id]);

  return (
    <div className="flex min-h-[40vh] items-center justify-center bg-white text-sm text-gray-500">
      Opening preview…
    </div>
  );
}
