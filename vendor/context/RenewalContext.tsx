'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { DocumentStreamProvider } from '@/context/DocumentStreamContext';
import {
  getVendorRenewQuickView,
  type RenewQuickViewData,
} from '@/services/renew/renewQuickView.service';
import { formatRenewDetailsRequestError } from '@/lib/renew/formatRenewRequestError';
import {
  pickActiveRenewalCycleId,
  readRenewalCycleNo,
  resolveRenewalCycleId,
  resolveRenewDisplayUrnStatus,
} from '@/lib/renew/renewCycleContext';
import { enrichVendorRenewUrnDetails } from '@/lib/renew/enrichRenewUrnDetails';
import { quickViewFromDetailsRoot } from '@/lib/renew/hydrateRenewWorkspace';
import { eoiService } from '@/services/product.service';
import {
  isVendorResubmitUrnStatus,
  parseVendorUrnTabReviewGuidance,
  type VendorUrnTabReviewGuidance,
} from '@/lib/urnTabReviewVendor';
import {
  pickRenewPayment,
  pickRenewPaymentFromUrnDetails,
} from '@/lib/renew/payments';
import {
  getVendorRenewUrnDetails,
  toRenewDetailsShape,
  type RenewContext,
  type VendorRenewUrnDetailsResult,
} from '@/services/renew/renewUrnDetails.service';

export type RenewalContextValue = {
  urnNo: string;
  processType: 'renewal';
  renewalCycleId: string | null;
  renewalCycleNo: number | null;
  urnStatus: number;
  productRenewStatus: number;
  vendorId?: string;
  renewContext: RenewContext | null;
  urnDetails: VendorRenewUrnDetailsResult | null;
  quickView: RenewQuickViewData | null;
  loading: boolean;
  detailsLoading: boolean;
  quickViewLoading: boolean;
  loadError: string | null;
  detailsLoadError: string | null;
  refetchDetails: () => Promise<void>;
  refetchQuickView: () => Promise<void>;
  refetchAll: () => Promise<void>;
  vendorTabReviewGuidance: VendorUrnTabReviewGuidance | null;
};

const RenewalCtx = createContext<RenewalContextValue | null>(null);

function readRenewalCycle(
  urnDetails: VendorRenewUrnDetailsResult | null,
  quickView: RenewQuickViewData | null
): { renewalCycleId: string | null; renewalCycleNo: number | null } {
  const merged: Record<string, unknown> = {
    ...(quickView as Record<string, unknown> | null),
    renewContext: urnDetails?.renewContext,
  };
  const renewalCycleId =
    resolveRenewalCycleId(null, { urnDetails, quickView }) ||
    pickActiveRenewalCycleId(merged) ||
    null;
  const renewalCycleNo =
    readRenewalCycleNo(merged) ?? readRenewalCycleNo(urnDetails?.rawRoot ?? null);
  return { renewalCycleId, renewalCycleNo };
}

function readUrnStatus(
  urnDetails: VendorRenewUrnDetailsResult | null,
  quickView: RenewQuickViewData | null
): number {
  const renewCtx = urnDetails?.renewContext;
  return resolveRenewDisplayUrnStatus({
    urnStatus:
      renewCtx?.urnStatus ??
      (quickView?.urnStatus != null ? Number(quickView.urnStatus) : undefined) ??
      (quickView?.urn_status != null ? Number(quickView.urn_status) : undefined),
    renewContext: renewCtx as Record<string, unknown> | null,
    quickView: quickView as Record<string, unknown> | null,
  });
}

function readProductRenewStatus(
  urnDetails: VendorRenewUrnDetailsResult | null,
  quickView: RenewQuickViewData | null
): number {
  const renewCtx = urnDetails?.renewContext;
  if (renewCtx?.productRenewStatus != null && Number.isFinite(renewCtx.productRenewStatus)) {
    return renewCtx.productRenewStatus;
  }

  const fromDetails = quickView?.product_details ?? quickView?.productDetails;
  if (fromDetails && typeof fromDetails === 'object') {
    const d = fromDetails as Record<string, unknown>;
    const v = d.productRenewStatus ?? d.product_renew_status;
    if (v != null && Number.isFinite(Number(v))) return Number(v);
  }
  const top = quickView?.productRenewStatus ?? quickView?.product_renew_status;
  return top != null && Number.isFinite(Number(top)) ? Number(top) : 0;
}

function readVendorId(
  urnDetails: VendorRenewUrnDetailsResult | null,
  quickView: RenewQuickViewData | null
): string | undefined {
  const fromRenew = urnDetails?.renewContext?.vendorId?.trim();
  if (fromRenew) return fromRenew;
  const fromQv = String(quickView?.vendorId ?? quickView?.vendor_id ?? '').trim();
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
  details: VendorRenewUrnDetailsResult
): Promise<VendorRenewUrnDetailsResult> {
  try {
    return await enrichVendorRenewUrnDetails(urnNo, details);
  } catch {
    return details;
  }
}

async function mergeVendorRenewQuickView(
  urnNo: string,
  details: VendorRenewUrnDetailsResult,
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
      const fetched = await getVendorRenewQuickView(urnNo, resolvedCycleHint ?? undefined);
      return mergeQuickView(fetched);
    } catch {
      /* keep derived quick-view */
    }
  }

  return quickView;
}

async function loadVendorRenewWorkspace(
  urnNo: string,
  cycleHint: string | null
): Promise<{ details: VendorRenewUrnDetailsResult; quickView: RenewQuickViewData }> {
  const trimmedCycle = cycleHint?.trim() || null;
  const [details, quickViewFromApi] = await Promise.all([
    getVendorRenewUrnDetails(urnNo, trimmedCycle, { include: 'full', enrich: false }),
    getVendorRenewQuickView(urnNo, trimmedCycle ?? undefined).catch(() => null),
  ]);

  const derivedQuickView = quickViewFromDetailsRoot(details.rawRoot);
  const quickView = await mergeVendorRenewQuickView(
    urnNo,
    details,
    derivedQuickView,
    trimmedCycle,
    quickViewFromApi
  );

  return { details, quickView };
}

function scheduleVendorRenewDetailsEnrichment(
  urnNo: string,
  details: VendorRenewUrnDetailsResult,
  onEnriched: (next: VendorRenewUrnDetailsResult) => void,
  isCancelled: () => boolean
): void {
  void applyDetailsEnrichmentIfNeeded(urnNo, details).then((enriched) => {
    if (!isCancelled()) onEnriched(enriched);
  });
}

type RenewWorkspaceLoadResult = {
  details: VendorRenewUrnDetailsResult | null;
  quickView: RenewQuickViewData | null;
  detailsLoadError: string | null;
  loadError: string | null;
};

function readApiErrorMessage(err: unknown, fallback: string): string {
  const rec = err as { response?: { data?: { message?: string } }; message?: string };
  return rec.response?.data?.message?.trim() || rec.message?.trim() || fallback;
}

/** When full details are forbidden (e.g. admin review), still load quick-view for Quick View + Payment tabs. */
async function loadVendorRenewWorkspaceResilient(
  urnNo: string,
  cycleHint: string | null
): Promise<RenewWorkspaceLoadResult> {
  try {
    const { details, quickView } = await loadVendorRenewWorkspace(urnNo, cycleHint);
    return { details, quickView, detailsLoadError: null, loadError: null };
  } catch (detailsErr: unknown) {
    const detailsLoadError =
      readApiErrorMessage(detailsErr, formatRenewDetailsRequestError(detailsErr, urnNo));

    try {
      const quickView = await getVendorRenewQuickView(urnNo, cycleHint ?? undefined);
      return {
        details: null,
        quickView,
        detailsLoadError,
        loadError: null,
      };
    } catch (quickViewErr: unknown) {
      return {
        details: null,
        quickView: null,
        detailsLoadError,
        loadError: readApiErrorMessage(quickViewErr, 'Failed to load renewal process'),
      };
    }
  }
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
  const [urnDetails, setUrnDetails] = useState<VendorRenewUrnDetailsResult | null>(null);
  const [quickView, setQuickView] = useState<RenewQuickViewData | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(true);
  const [quickViewLoading, setQuickViewLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [detailsLoadError, setDetailsLoadError] = useState<string | null>(null);
  const [vendorTabReviewGuidance, setVendorTabReviewGuidance] =
    useState<VendorUrnTabReviewGuidance | null>(null);

  const renewalCycleIdOverrideRef = useRef(renewalCycleIdOverride);
  renewalCycleIdOverrideRef.current = renewalCycleIdOverride;

  const resolveCycleHint = useCallback(
    (details: VendorRenewUrnDetailsResult | null, qv: RenewQuickViewData | null) =>
      renewalCycleIdOverride?.trim() ||
      resolveRenewalCycleId(null, { urnDetails: details, quickView: qv }) ||
      details?.renewContext?.renewalCycleId ||
      pickActiveRenewalCycleId(qv as Record<string, unknown>) ||
      null,
    [renewalCycleIdOverride]
  );

  const loadVendorTabReviewGuidance = useCallback(
    async (
      details: VendorRenewUrnDetailsResult | null,
      qv: RenewQuickViewData | null,
      cycleHint: string | null
    ) => {
      const status = readUrnStatus(details, qv);
      if (!isVendorResubmitUrnStatus(status)) {
        setVendorTabReviewGuidance(null);
        return;
      }
      try {
        const response = await eoiService.getVendorUrnTabReviewGuidance(urnNo, {
          renewalCycleId: cycleHint,
        });
        setVendorTabReviewGuidance(parseVendorUrnTabReviewGuidance(response));
      } catch {
        setVendorTabReviewGuidance(null);
      }
    },
    [urnNo]
  );

  const refetchDetails = useCallback(async () => {
    if (!urnNo) return;
    setDetailsLoading(true);
    setDetailsLoadError(null);
    try {
      const cycleHint = resolveCycleHint(urnDetails, quickView);
      const result = await loadVendorRenewWorkspaceResilient(urnNo, cycleHint);
      setUrnDetails(result.details);
      setQuickView(result.quickView);
      setDetailsLoadError(result.detailsLoadError);
      setLoadError(result.loadError);
      if (result.details) {
        scheduleVendorRenewDetailsEnrichment(
          urnNo,
          result.details,
          setUrnDetails,
          () => false
        );
      }
      await loadVendorTabReviewGuidance(
        result.details,
        result.quickView,
        resolveCycleHint(result.details, result.quickView)
      );
    } catch (err: unknown) {
      setUrnDetails(null);
      setQuickView(null);
      setDetailsLoadError(readApiErrorMessage(err, 'Failed to load GET /renew/details/{urn_no}'));
      setLoadError(readApiErrorMessage(err, 'Failed to load renewal process'));
    } finally {
      setDetailsLoading(false);
      setQuickViewLoading(false);
    }
  }, [urnNo, urnDetails, quickView, resolveCycleHint, loadVendorTabReviewGuidance]);

  const refetchQuickView = useCallback(async () => {
    if (!urnNo) return;
    setQuickViewLoading(true);
    try {
      const cycleHint = resolveCycleHint(urnDetails, quickView);
      const data = await getVendorRenewQuickView(urnNo, cycleHint ?? undefined);
      setQuickView(data);
      setLoadError(null);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data
          ?.message ||
        (err as { message?: string })?.message ||
        'Failed to load renewal quick view';
      setLoadError(message);
      setQuickView(null);
      throw err;
    } finally {
      setQuickViewLoading(false);
    }
  }, [urnNo, urnDetails, quickView, resolveCycleHint, loadVendorTabReviewGuidance]);

  const refetchAll = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent === true;
    setLoadError(null);
    setDetailsLoadError(null);
    if (!silent) {
      setDetailsLoading(true);
      setQuickViewLoading(true);
    }
    try {
      const cycleHint = resolveCycleHint(urnDetails, quickView);
      const result = await loadVendorRenewWorkspaceResilient(urnNo, cycleHint);
      setUrnDetails(result.details);
      setQuickView(result.quickView);
      setDetailsLoadError(result.detailsLoadError);
      setLoadError(result.loadError);
      if (result.details) {
        scheduleVendorRenewDetailsEnrichment(
          urnNo,
          result.details,
          setUrnDetails,
          () => false
        );
      }
      await loadVendorTabReviewGuidance(
        result.details,
        result.quickView,
        resolveCycleHint(result.details, result.quickView)
      );
    } catch (err: unknown) {
      setUrnDetails(null);
      setQuickView(null);
      setDetailsLoadError(formatRenewDetailsRequestError(err, urnNo));
      setLoadError(readApiErrorMessage(err, 'Failed to load renewal process'));
    } finally {
      setDetailsLoading(false);
      setQuickViewLoading(false);
    }
  }, [urnNo, urnDetails, quickView, resolveCycleHint, loadVendorTabReviewGuidance]);

  useEffect(() => {
    if (!urnNo) return;
    let cancelled = false;

    const load = async () => {
      setLoadError(null);
      setDetailsLoadError(null);
      setDetailsLoading(true);
      setQuickViewLoading(true);

      try {
        const cycleOverride = renewalCycleIdOverrideRef.current?.trim() || null;
        const result = await loadVendorRenewWorkspaceResilient(urnNo, cycleOverride);
        if (cancelled) return;
        setUrnDetails(result.details);
        setQuickView(result.quickView);
        setDetailsLoadError(result.detailsLoadError);
        setLoadError(result.loadError);
        if (result.details) {
          scheduleVendorRenewDetailsEnrichment(
            urnNo,
            result.details,
            setUrnDetails,
            () => cancelled
          );
        }
        await loadVendorTabReviewGuidance(
          result.details,
          result.quickView,
          cycleOverride || resolveCycleHint(result.details, result.quickView)
        );
      } catch (err: unknown) {
        if (cancelled) return;
        setUrnDetails(null);
        setQuickView(null);
        setDetailsLoadError(formatRenewDetailsRequestError(err, urnNo));
        setLoadError(readApiErrorMessage(err, 'Failed to load renewal process'));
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
  }, [urnNo, loadVendorTabReviewGuidance, resolveCycleHint]);

  const renewContext = urnDetails?.renewContext ?? null;
  const { renewalCycleId: resolvedCycleId, renewalCycleNo } = useMemo(
    () => readRenewalCycle(urnDetails, quickView),
    [urnDetails, quickView]
  );
  const renewalCycleId = renewalCycleIdOverride?.trim() || resolvedCycleId;
  const loading = detailsLoading && urnDetails === null && quickView === null;

  const value = useMemo<RenewalContextValue>(
    () => ({
      urnNo,
      processType: 'renewal',
      renewalCycleId,
      renewalCycleNo,
      urnStatus: readUrnStatus(urnDetails, quickView),
      productRenewStatus: readProductRenewStatus(urnDetails, quickView),
      vendorId: readVendorId(urnDetails, quickView),
      renewContext,
      urnDetails,
      quickView,
      loading,
      detailsLoading,
      quickViewLoading,
      loadError,
      detailsLoadError,
      refetchDetails,
      refetchQuickView,
      refetchAll,
      vendorTabReviewGuidance,
    }),
    [
      urnNo,
      renewalCycleId,
      renewalCycleNo,
      renewContext,
      urnDetails,
      quickView,
      loading,
      detailsLoading,
      quickViewLoading,
      loadError,
      detailsLoadError,
      refetchDetails,
      refetchQuickView,
      refetchAll,
      vendorTabReviewGuidance,
    ]
  );

  const documentStreamValue = useMemo(
    () => ({
      urnNo,
      processType: 'renewal' as const,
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
  if (!ctx) {
    throw new Error('useRenewalContext must be used within RenewalProvider');
  }
  return ctx;
}

export function useRenewalContextOptional(): RenewalContextValue | null {
  return useContext(RenewalCtx);
}
