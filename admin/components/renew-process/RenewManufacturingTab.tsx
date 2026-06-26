"use client";

import { useMemo } from "react";
import { useRenewalContext } from "@/context/RenewalContext";
import { RenewAdminProcessTabShell } from "@/components/renew-process/RenewAdminProcessTabShell";
import { urnDetailsTheme } from "@/components/products/urn-details/urnDetailsTheme";
import { AdminRenewManufacturingProcessView } from "@/components/renew-process/AdminRenewManufacturingProcessView";
import { getRenewDetailsPrimaryRow, toAdminRenewDetailsShape } from "@/lib/renew/renewDetailsExtract";
import { buildRenewProcessBundles } from "@/lib/renew/renewProcessBundles";

export default function RenewManufacturingTab() {
  const { urnDetails, quickView, detailsLoading } = useRenewalContext();
  const detailsShape = useMemo(() => toAdminRenewDetailsShape(urnDetails), [urnDetails]);
  const bundles = useMemo(
    () => buildRenewProcessBundles(urnDetails, quickView as Record<string, unknown> | null),
    [urnDetails, quickView]
  );

  const mfgId = String(
    getRenewDetailsPrimaryRow(detailsShape)?.process_manufacturing &&
      typeof getRenewDetailsPrimaryRow(detailsShape)?.process_manufacturing === "object"
      ? ((getRenewDetailsPrimaryRow(detailsShape)?.process_manufacturing as Record<string, unknown>)._id ?? "")
      : ""
  );

  if (detailsLoading) {
    return (
      <div className={`${urnDetailsTheme.contentCard} py-10 text-center text-sm text-gray-500`}>
        Loading manufacturing section...
      </div>
    );
  }

  return (
    <RenewAdminProcessTabShell
      tabKey="manufacturing-process"
      commentSuffix={`manufacturing-${mfgId || "none"}`}
      scrollLongCommentPanels
    >
      <AdminRenewManufacturingProcessView bundles={bundles} />
    </RenewAdminProcessTabShell>
  );
}
