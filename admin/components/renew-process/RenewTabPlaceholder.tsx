"use client";

import { urnDetailsTheme } from "@/components/products/urn-details/urnDetailsTheme";

export default function RenewTabPlaceholder({ title }: { title: string }) {
  return (
    <div className={`${urnDetailsTheme.contentCard} border-dashed text-center`}>
      <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{title}</p>
      <p className="mt-2 text-xs text-gray-500">
        Renewal tab shell is ready. Wire this tab to the matching <code className="text-[11px]">/renew/...</code> API
        next.
      </p>
    </div>
  );
}
