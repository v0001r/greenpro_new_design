"use client";

import { useMemo } from "react";
import { useRenewalContext } from "@/context/RenewalContext";
import { RenewAdminProcessTabShell } from "@/components/renew-process/RenewAdminProcessTabShell";
import { urnDetailsTheme } from "@/components/products/urn-details/urnDetailsTheme";
import { AdminRenewWasteManagementProcessView } from "@/components/renew-process/AdminRenewWasteManagementProcessView";
import { getRenewDetailsPrimaryRow, toAdminRenewDetailsShape } from "@/lib/renew/renewDetailsExtract";
import { buildRenewProcessBundles } from "@/lib/renew/renewProcessBundles";

export default function RenewWasteManagementTab() {
  const { urnDetails, quickView, detailsLoading } = useRenewalContext();
  const detailsShape = useMemo(() => toAdminRenewDetailsShape(urnDetails), [urnDetails]);
  const bundles = useMemo(
    () => buildRenewProcessBundles(urnDetails, quickView as Record<string, unknown> | null),
    [urnDetails, quickView]
  );

  const wmId = String(
    getRenewDetailsPrimaryRow(detailsShape)?.process_waste_management &&
      typeof getRenewDetailsPrimaryRow(detailsShape)?.process_waste_management === "object"
      ? ((getRenewDetailsPrimaryRow(detailsShape)?.process_waste_management as Record<string, unknown>)._id ?? "")
      : ""
  );

  if (detailsLoading) {
    return (
      <div className={`${urnDetailsTheme.contentCard} py-10 text-center text-sm text-gray-500`}>
        Loading waste management section...
      </div>
    );
  }

  return (
    <RenewAdminProcessTabShell
      tabKey="waste-management"
      commentSuffix={`waste-management-${wmId || "none"}`}
      scrollLongCommentPanels
    >
      <AdminRenewWasteManagementProcessView bundles={bundles} />
    </RenewAdminProcessTabShell>
  );
}
