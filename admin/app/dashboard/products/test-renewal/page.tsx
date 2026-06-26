"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FiHome } from "react-icons/fi";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/Button";
import { nextAdminRoute } from "@/lib/adminBasePath";
import { buildRenewCycleSnapshot, type RenewCycleSnapshot } from "@/lib/renew/renewCycleContext";
import { getAdminRenewQuickView } from "@/lib/renew/renewQuickView.service";
import { getRenewUrnStatusLabel, RENEW_URN_STATUS } from "@/lib/renew/urnStatus";
import {
  patchRenewTestValidity,
  type PatchRenewTestValidityResult,
} from "@/lib/renew/renewTestValidity.service";

type QuickViewRow = Record<string, unknown> & {
  product_details?: Record<string, unknown>;
  products?: unknown[];
};

function unwrapData(input: unknown): QuickViewRow {
  if (!input || typeof input !== "object") return {};
  const root = input as Record<string, unknown>;
  const data = (root.data as Record<string, unknown> | undefined) ?? root;
  return (data ?? {}) as QuickViewRow;
}

function readValidTill(data: QuickViewRow | null): string {
  if (!data) return "";
  const details = data.product_details ?? {};
  return String(
    details.validTillDate ??
      details.validTill ??
      details.valid_till ??
      details.valid_till_date ??
      details.validityTill ??
      ""
  ).trim();
}

function toInputDate(value: string): string {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function snapshotFromQuickView(quickView: QuickViewRow | null): RenewCycleSnapshot | null {
  if (!quickView) return null;
  return buildRenewCycleSnapshot(quickView);
}

function snapshotFromPatch(result: PatchRenewTestValidityResult): RenewCycleSnapshot {
  return {
    renewalCycleId: result.renewalCycleId,
    renewalCycleNo: result.renewalCycleNo,
    cycleStatus: result.cycleStatus,
    urnStatus: result.urnStatus,
    productRenewStatus: result.productRenewStatus,
    validTill: result.validTillDate,
  };
}

function isFreshRenewalSnapshot(snapshot: RenewCycleSnapshot | null): boolean {
  if (!snapshot) return false;
  return (
    snapshot.urnStatus >= RENEW_URN_STATUS.PAYMENT_PENDING &&
    snapshot.urnStatus <= RENEW_URN_STATUS.FINAL_VERIFICATION_PENDING
  );
}

export default function TestRenewalPage() {
  const [urnNo, setUrnNo] = useState("");
  const [loadingProduct, setLoadingProduct] = useState(false);
  const [updatingValidTill, setUpdatingValidTill] = useState(false);
  const [quickView, setQuickView] = useState<QuickViewRow | null>(null);
  const [validTillInput, setValidTillInput] = useState("");
  const [snapshot, setSnapshot] = useState<RenewCycleSnapshot | null>(null);

  const trimmedUrn = urnNo.trim();
  const loadedValidTill = readValidTill(quickView);
  const displayValidTill = snapshot?.validTill || loadedValidTill;

  const loadProductByUrn = async (): Promise<void> => {
    if (!trimmedUrn) {
      toast.error("Enter URN number first.");
      return;
    }
    setLoadingProduct(true);
    try {
      const parsed = unwrapData(
        await getAdminRenewQuickView(trimmedUrn, snapshot?.renewalCycleId ?? null)
      );
      setQuickView(parsed);
      setValidTillInput(toInputDate(readValidTill(parsed)));
      setSnapshot(snapshotFromQuickView(parsed));
      toast.success("URN loaded.");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data
          ?.message ||
        (err as { message?: string })?.message ||
        "Failed to load URN details";
      toast.error(msg);
      setQuickView(null);
      setSnapshot(null);
    } finally {
      setLoadingProduct(false);
    }
  };

  const updateValidTill = async () => {
    if (!trimmedUrn) {
      toast.error("Enter URN number first.");
      return;
    }
    if (!validTillInput) {
      toast.error("Select a valid till date.");
      return;
    }
    setUpdatingValidTill(true);
    try {
      const result = await patchRenewTestValidity({
        urnNo: trimmedUrn,
        validTillDate: validTillInput,
        startNewRenewalCycle: true,
      });
      const nextSnapshot = snapshotFromPatch(result);
      setSnapshot(nextSnapshot);

      if (isFreshRenewalSnapshot(nextSnapshot)) {
        toast.success(
          nextSnapshot.renewalCycleNo != null
            ? `Valid till updated. Renewal cycle ${nextSnapshot.renewalCycleNo} is active — open renew process for a fresh flow.`
            : "Valid till updated. A new renewal cycle should be active — open renew process."
        );
      } else {
        toast.warn(
          "Valid till saved, but URN still looks completed (status 11). Backend must start a new cycle — see admin/docs/BACKEND-RENEW-TEST-VALIDITY-DATE.md."
        );
      }

      await loadProductByUrn();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data
          ?.message ||
        (err as { message?: string })?.message ||
        "Failed to update valid till date";
      toast.error(msg);
    } finally {
      setUpdatingValidTill(false);
    }
  };

  const renewProcessHref = useMemo(() => {
    if (!trimmedUrn) return "";
    const base = `/dashboard/products/renew/urn/${encodeURIComponent(trimmedUrn)}/quick-view`;
    const cycle = snapshot?.renewalCycleId?.trim();
    if (!cycle) return base;
    return `${base}?renewalCycleId=${encodeURIComponent(cycle)}`;
  }, [trimmedUrn, snapshot?.renewalCycleId]);

  const showStaleWarning =
    snapshot != null &&
    snapshot.urnStatus === RENEW_URN_STATUS.VERIFICATION_COMPLETED &&
    snapshot.cycleStatus === "in_progress";

  return (
    <div className="min-w-0 space-y-6">
      <div>
        <nav className="mb-2 flex items-center gap-2 text-sm text-gray-500">
          <Link href="/dashboard" className="inline-flex hover:text-gray-700">
            <FiHome size={16} />
          </Link>
          <span>{">"}</span>
          <Link href="/dashboard/products/certified" className="hover:text-[#28a745]">
            Products
          </Link>
          <span>{">"}</span>
          <span className="font-medium text-gray-900">Test Renewal</span>
        </nav>
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Test Renewal (Temporary)</h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Update validity till date and start a new renewal cycle for manual testing. Each update should
          increment cycle no. and reset payment/documents for that cycle only.
        </p>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700/40 dark:bg-amber-500/10 dark:text-amber-200">
        Renewal starts based on validity date windows. Use only test URNs/data. Backend must implement{" "}
        <code className="text-xs">PATCH /renew/admin/test-validity</code> (see{" "}
        <code className="text-xs">BACKEND-RENEW-TEST-VALIDITY-DATE.md</code>).
      </div>

      {showStaleWarning ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200">
          Cycle is <strong>in progress</strong> but URN status is still <strong>11 (completed)</strong>.
          API should set <code className="text-xs">urn_status = 12</code> when starting a new test cycle.
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 lg:grid-cols-3">
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase text-gray-600">URN Number</label>
          <input
            value={urnNo}
            onChange={(e) => setUrnNo(e.target.value)}
            placeholder="Enter URN (e.g. URN-20240416161159)"
            className="h-11 w-full rounded-lg border border-gray-200 px-3 text-sm dark:border-gray-700 dark:bg-gray-950"
          />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase text-gray-600">Update Valid Till Date</label>
          <input
            type="date"
            value={validTillInput}
            onChange={(e) => setValidTillInput(e.target.value)}
            className="h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-950"
          />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase text-gray-600">Current Valid Till</label>
          <div className="h-11 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm leading-[44px] text-gray-700 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-200">
            {displayValidTill || "—"}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 lg:col-span-3">
          <Button variant="outline" size="sm" onClick={() => void loadProductByUrn()} disabled={loadingProduct}>
            {loadingProduct ? "Loading..." : "Load URN"}
          </Button>
          <Button variant="primary" size="sm" onClick={() => void updateValidTill()} disabled={updatingValidTill}>
            {updatingValidTill ? "Updating..." : "Update valid till & new cycle"}
          </Button>

          {renewProcessHref ? (
            <Link
              href={nextAdminRoute(renewProcessHref)}
              className="text-sm font-semibold text-[#28a745] hover:underline"
            >
              Open renew process (cycle {snapshot?.renewalCycleNo ?? "—"}) →
            </Link>
          ) : null}
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="mb-3 text-sm font-semibold uppercase text-gray-700 dark:text-gray-200">Current Snapshot</h2>
        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-gray-500">URN</dt>
            <dd className="font-medium text-gray-900 dark:text-gray-100">{trimmedUrn || "—"}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Renewal cycle no.</dt>
            <dd className="font-medium text-gray-900 dark:text-gray-100">
              {snapshot?.renewalCycleNo ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Renewal cycle id</dt>
            <dd className="break-all font-mono text-xs text-gray-900 dark:text-gray-100">
              {snapshot?.renewalCycleId ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Cycle status</dt>
            <dd className="font-medium text-gray-900 dark:text-gray-100">
              {snapshot?.cycleStatus || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">URN status (workflow)</dt>
            <dd className="font-medium text-gray-900 dark:text-gray-100">
              {snapshot
                ? `${snapshot.urnStatus} — ${getRenewUrnStatusLabel(snapshot.urnStatus)}`
                : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Product renew status</dt>
            <dd className="font-medium text-gray-900 dark:text-gray-100">
              {snapshot?.productRenewStatus ?? "—"}
            </dd>
          </div>
        </dl>
        {snapshot && !isFreshRenewalSnapshot(snapshot) ? (
          <p className="mt-4 text-sm text-amber-800 dark:text-amber-200">
            For a fresh test run, URN status should be 12–17 (not 11). Share{" "}
            <code className="text-xs">BACKEND-RENEW-TEST-VALIDITY-DATE.md</code> with the API team if this
            stays at completed after update.
          </p>
        ) : null}
      </div>
    </div>
  );
}
