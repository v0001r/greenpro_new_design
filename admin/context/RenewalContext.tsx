"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { DocumentStreamProvider } from "@/context/DocumentStreamContext";
import { pickRenewalCycleId } from "@/lib/renew/renewApiEnvelope";
import {
  pickActiveRenewalCycleId,
  readRenewalCycleNo,
  resolveRenewalCycleId,
  resolveRenewDisplayUrnStatus,
} from "@/lib/renew/renewCycleContext";
import { pickRenewPayment, pickRenewPaymentFromUrnDetails } from "@/lib/renew/payments";
import { getAdminRenewQuickView, type RenewQuickViewData } from "@/lib/renew/renewQuickView.service";
import { formatRenewDetailsRequestError } from "@/lib/renew/formatRenewRequestError";
import { enrichAdminRenewUrnDetails } from "@/lib/renew/enrichRenewUrnDetails";
import { quickViewFromDetailsRoot } from "@/lib/renew/hydrateRenewWorkspace";
import {
  getAdminRenewUrnDetails,
  type AdminRenewUrnDetailsResult,
  type RenewContext,
  type RenewUrnContext,
} from "@/lib/renew/renewUrnDetails.service";
import type { UrnTabReviewResponse } from "@/lib/urnTabReview";

export type RenewalContextValue = {
  urnNo: string;
  processType: "renewal";
  renewalCycleId: string | null;
  renewalCycleNo: number | null;
  urnStatus: number;
  productRenewStatus: number;
  vendorId?: string;
  manufacturerId?: string;
  urnContext: RenewUrnContext | null;
  renewContext: RenewContext | null;
  urnDetails: AdminRenewUrnDetailsResult | null;
  quickView: RenewQuickViewData | null;
  tabReviews: UrnTabReviewResponse | null;
  processComments: Record<string, unknown> | null;
  loading: boolean;
  detailsLoading: boolean;
  quickViewLoading: boolean;
  loadError: string | null;
  detailsLoadError: string | null;
  refetchDetails: () => Promise<void>;
  refetchQuickView: () => Promise<void>;
  refetchAll: () => Promise<void>;
};

const RenewalCtx = createContext<RenewalContextValue | null>(null);

function readRenewalCycle(
  urnDetails: AdminRenewUrnDetailsResult | null,
  quickView: RenewQuickViewData | null
): {
  renewalCycleId: string | null;
  renewalCycleNo: number | null;
} {
  const merged: Record<string, unknown> = {
    ...(quickView as Record<string, unknown> | null),
    renewContext:
      urnDetails?.renewContext ??
      (quickView as Record<string, unknown> | null)?.renewContext ??
      (quickView as Record<string, unknown> | null)?.renew_context,
  };

  const renewalCycleId =
    resolveRenewalCycleId(null, { urnDetails, quickView }) ||
    pickActiveRenewalCycleId(merged) ||
    pickRenewalCycleId(merged) ||
    null;

  const renewalCycleNo = readRenewalCycleNo(merged) ?? readRenewalCycleNo(urnDetails?.rawRoot ?? null);

  return { renewalCycleId, renewalCycleNo };
}

function readUrnStatus(
  urnContext: RenewUrnContext | null,
  renewContext: RenewContext | null,
  quickView: RenewQuickViewData | null
): number {
  return resolveRenewDisplayUrnStatus({
    urnStatus:
      urnContext?.urnStatus ??
      renewContext?.urnStatus ??
      (quickView?.urnStatus != null ? Number(quickView.urnStatus) : undefined) ??
      (quickView?.urn_status != null ? Number(quickView.urn_status) : undefined),
    renewContext: renewContext as Record<string, unknown> | null,
    quickView: quickView as Record<string, unknown> | null,
  });
}

function readProductRenewStatus(
  urnContext: RenewUrnContext | null,
  renewContext: RenewContext | null,
  quickView: RenewQuickViewData | null
): number {
  if (renewContext?.productRenewStatus != null && Number.isFinite(renewContext.productRenewStatus)) {
    return renewContext.productRenewStatus;
  }
  if (urnContext?.productRenewStatus != null && Number.isFinite(urnContext.productRenewStatus)) {
    return urnContext.productRenewStatus;
  }
  const top = quickView?.productRenewStatus ?? quickView?.product_renew_status;
  return top != null && Number.isFinite(Number(top)) ? Number(top) : 0;
}

function readVendorId(
  urnContext: RenewUrnContext | null,
  quickView: RenewQuickViewData | null
): string | undefined {
  const fromCtx = urnContext?.vendorId?.trim();
  if (fromCtx) return fromCtx;
  const fromQv = String(quickView?.vendorId ?? quickView?.vendor_id ?? "").trim();
  return fromQv || undefined;
}

function readManufacturerId(
  urnContext: RenewUrnContext | null,
  quickView: RenewQuickViewData | null
): string | undefined {
  const fromCtx = urnContext?.manufacturerId?.trim();
  if (fromCtx) return fromCtx;
  const fromQv = String(quickView?.manufacturerId ?? quickView?.manufacturer_id ?? "").trim();
  return fromQv || undefined;
}

function hasDerivedQuickViewFields(quickView: RenewQuickViewData): boolean {
  const qv = quickView as Record<string, unknown>;
  return Boolean(
    qv.renewContext ||
      qv.payment ||
      qv.category ||
      qv.manufacturer ||
      (Array.isArray(qv.products) && qv.products.length > 0) ||
      (Array.isArray(qv.product_details_list) && qv.product_details_list.length > 0)
  );
}

async function applyDetailsEnrichmentIfNeeded(
  urnNo: string,
  details: AdminRenewUrnDetailsResult
): Promise<AdminRenewUrnDetailsResult> {
  try {
    return await enrichAdminRenewUrnDetails(urnNo, details);
  } catch {
    return details;
  }
}

async function mergeAdminRenewQuickView(
  urnNo: string,
  details: AdminRenewUrnDetailsResult,
  quickView: RenewQuickViewData,
  cycleHint: string | null,
  quickViewFromApi: RenewQuickViewData | null
): Promise<RenewQuickViewData> {
  const resolvedCycleHint =
    cycleHint?.trim() ||
    resolveRenewalCycleId(null, { urnDetails: details, quickView }) ||
    null;

  const hasRenewPayment = Boolean(
    pickRenewPaymentFromUrnDetails(details, resolvedCycleHint) ??
      pickRenewPayment(quickView, resolvedCycleHint)
  );

  const mergeQuickView = (apiData: RenewQuickViewData): RenewQuickViewData =>
    ({
      ...(quickView as Record<string, unknown>),
      ...apiData,
      payment: apiData.payment ?? (quickView as Record<string, unknown>).payment,
      payments: apiData.payments ?? (quickView as Record<string, unknown>).payments,
    }) as RenewQuickViewData;

  if (quickViewFromApi) {
    return mergeQuickView(quickViewFromApi);
  }

  if (!hasRenewPayment || !hasDerivedQuickViewFields(quickView)) {
    try {
      const fetched = await getAdminRenewQuickView(urnNo, resolvedCycleHint);
      return mergeQuickView(fetched);
    } catch {
      /* keep derived quick-view */
    }
  }

  return quickView;
}

/** Single `include=full` workspace load; quick-view merged in parallel when needed. */
async function loadAdminRenewWorkspace(
  urnNo: string,
  cycleHint: string | null
): Promise<{
  details: AdminRenewUrnDetailsResult;
  quickView: RenewQuickViewData;
}> {
  const trimmedCycle = cycleHint?.trim() || null;
  const [details, quickViewFromApi] = await Promise.all([
    getAdminRenewUrnDetails(urnNo, trimmedCycle, { include: "full", enrich: false }),
    getAdminRenewQuickView(urnNo, trimmedCycle).catch(() => null),
  ]);

  const derivedQuickView = quickViewFromDetailsRoot(details.rawRoot);
  const quickView = await mergeAdminRenewQuickView(
    urnNo,
    details,
    derivedQuickView,
    trimmedCycle,
    quickViewFromApi
  );

  return { details, quickView };
}

function scheduleAdminRenewDetailsEnrichment(
  urnNo: string,
  details: AdminRenewUrnDetailsResult,
  onEnriched: (next: AdminRenewUrnDetailsResult) => void,
  isCancelled: () => boolean
): void {
  void applyDetailsEnrichmentIfNeeded(urnNo, details).then((enriched) => {
    if (!isCancelled()) onEnriched(enriched);
  });
}

export function RenewalProvider({
  urnNo,
  renewalCycleIdOverride,
  children,
}: {
  urnNo: string;
  renewalCycleIdOverride?: string;
  children: ReactNode;
}) {
  const [urnDetails, setUrnDetails] = useState<AdminRenewUrnDetailsResult | null>(null);
  const [quickView, setQuickView] = useState<RenewQuickViewData | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(true);
  const [quickViewLoading, setQuickViewLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [detailsLoadError, setDetailsLoadError] = useState<string | null>(null);

  const renewalCycleIdOverrideRef = useRef(renewalCycleIdOverride);
  renewalCycleIdOverrideRef.current = renewalCycleIdOverride;

  const resolveCycleHint = useCallback(
    (details: AdminRenewUrnDetailsResult | null, qv: RenewQuickViewData | null) =>
      renewalCycleIdOverride?.trim() ||
      resolveRenewalCycleId(null, { urnDetails: details, quickView: qv }) ||
      details?.renewContext?.renewalCycleId ||
      pickActiveRenewalCycleId({
        renewContext: details?.renewContext ?? undefined,
        ...(qv as Record<string, unknown> | null),
      }) ||
      null,
    [renewalCycleIdOverride]
  );

  const refetchDetails = useCallback(async () => {
    if (!urnNo) return;
    const isInitialLoad = urnDetails === null;
    if (isInitialLoad) setDetailsLoading(true);
    setDetailsLoadError(null);
    try {
      const cycleHint = resolveCycleHint(urnDetails, quickView);
      const { details, quickView: qv } = await loadAdminRenewWorkspace(urnNo, cycleHint);
      setUrnDetails(details);
      setQuickView(qv);
      setDetailsLoadError(null);
      setLoadError(null);
      scheduleAdminRenewDetailsEnrichment(urnNo, details, setUrnDetails, () => false);
    } catch (err: unknown) {
      setUrnDetails(null);
      setDetailsLoadError(formatRenewDetailsRequestError(err, urnNo));
    } finally {
      setDetailsLoading(false);
      setQuickViewLoading(false);
    }
  }, [urnNo, urnDetails, quickView, resolveCycleHint]);

  const refetchQuickView = useCallback(async () => {
    if (!urnNo) return;
    setQuickViewLoading(true);
    try {
      const cycleHint = resolveCycleHint(urnDetails, quickView);
      const data = await getAdminRenewQuickView(urnNo, cycleHint);
      setQuickView(data);
      setLoadError(null);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data
          ?.message ||
        (err as { message?: string })?.message ||
        "Failed to load renewal quick view";
      setLoadError(message);
      setQuickView(null);
      throw err;
    } finally {
      setQuickViewLoading(false);
    }
  }, [urnNo, urnDetails, quickView, resolveCycleHint]);

  const refetchAll = useCallback(async () => {
    if (!urnNo) return;
    setLoadError(null);
    setDetailsLoadError(null);
    const isInitialLoad = urnDetails === null && quickView === null;
    if (isInitialLoad) {
      setDetailsLoading(true);
      setQuickViewLoading(true);
    }
    try {
      const cycleHint = resolveCycleHint(urnDetails, quickView);
      const { details, quickView: qv } = await loadAdminRenewWorkspace(urnNo, cycleHint);
      setUrnDetails(details);
      setQuickView(qv);
      setDetailsLoadError(null);
      setLoadError(null);
      scheduleAdminRenewDetailsEnrichment(urnNo, details, setUrnDetails, () => false);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data
          ?.message ||
        (err as { message?: string })?.message ||
        "Failed to load renewal process";
      setLoadError(message);
      setDetailsLoadError(formatRenewDetailsRequestError(err, urnNo));
    } finally {
      setDetailsLoading(false);
      setQuickViewLoading(false);
    }
  }, [urnNo, urnDetails, quickView, resolveCycleHint]);

  useEffect(() => {
    if (!urnNo) return;
    let cancelled = false;

    const load = async () => {
      setLoadError(null);
      setDetailsLoadError(null);
      setUrnDetails(null);
      setQuickView(null);
      setDetailsLoading(true);
      setQuickViewLoading(true);

      const cycleOverride = renewalCycleIdOverrideRef.current?.trim() || null;

      try {
        const { details, quickView: qv } = await loadAdminRenewWorkspace(urnNo, cycleOverride);
        if (cancelled) return;
        setUrnDetails(details);
        setQuickView(qv);
        setDetailsLoadError(null);
        setLoadError(null);
        scheduleAdminRenewDetailsEnrichment(urnNo, details, setUrnDetails, () => cancelled);
      } catch (err: unknown) {
        if (cancelled) return;
        setUrnDetails(null);
        setQuickView(null);
        setDetailsLoadError(formatRenewDetailsRequestError(err, urnNo));
        setLoadError(
          (err as { message?: string })?.message || "Failed to load renewal process"
        );
      } finally {
        if (!cancelled) {
          setDetailsLoading(false);
          setQuickViewLoading(false);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [urnNo]);

  const urnContext = urnDetails?.urnContext ?? null;
  const renewContext = urnDetails?.renewContext ?? null;
  const tabReviews = urnDetails?.tabReviews ?? null;
  const processComments = urnDetails?.processComments ?? null;
  const { renewalCycleId: resolvedCycleId, renewalCycleNo } = useMemo(
    () => readRenewalCycle(urnDetails, quickView),
    [urnDetails, quickView]
  );
  const renewalCycleId = renewalCycleIdOverride?.trim() || resolvedCycleId;
  const loading = detailsLoading && urnDetails === null && quickView === null;

  const value = useMemo<RenewalContextValue>(
    () => ({
      urnNo,
      processType: "renewal",
      renewalCycleId,
      renewalCycleNo,
      urnStatus: readUrnStatus(urnContext, renewContext, quickView),
      productRenewStatus: readProductRenewStatus(urnContext, renewContext, quickView),
      vendorId: readVendorId(urnContext, quickView),
      manufacturerId: readManufacturerId(urnContext, quickView),
      urnContext,
      renewContext,
      urnDetails,
      quickView,
      tabReviews,
      processComments,
      loading,
      detailsLoading,
      quickViewLoading,
      loadError,
      detailsLoadError,
      refetchDetails,
      refetchQuickView,
      refetchAll,
    }),
    [
      urnNo,
      renewalCycleId,
      renewalCycleNo,
      urnContext,
      renewContext,
      urnDetails,
      quickView,
      tabReviews,
      processComments,
      loading,
      detailsLoading,
      quickViewLoading,
      loadError,
      detailsLoadError,
      refetchDetails,
      refetchQuickView,
      refetchAll,
    ]
  );

  const documentStreamValue = useMemo(
    () => ({
      urnNo,
      processType: "renewal" as const,
      renewalCycleId: renewalCycleId ?? undefined,
    }),
    [urnNo, renewalCycleId]
  );

  return (
    <RenewalCtx.Provider value={value}>
      <DocumentStreamProvider value={documentStreamValue}>{children}</DocumentStreamProvider>
    </RenewalCtx.Provider>
  );
}

export function useRenewalContext(): RenewalContextValue {
  const ctx = useContext(RenewalCtx);
  if (!ctx) throw new Error("useRenewalContext must be used within RenewalProvider");
  return ctx;
}

