"use client";

import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { setFlashToast } from "@/lib/flashToast";
import { formatApiError as formatAxiosApiError } from "@/lib/formatApiError";
import { api } from "@/lib/api";
import { adminProductDetailsByUrnPath } from "@/lib/uncertifiedProductWorkflow";
import { normalizeProductDetailsPayload } from "@/lib/urnProductDetailsNormalize";
import { Button } from "@/components/ui/Button";
import {
  executeUrnMerge,
  fetchUrnMergePreview,
  type UrnMergePreview,
} from "@/lib/products/urnMerge.service";
import { useModuleActions } from "@/hooks/useModuleActions";

type SourceContext = {
  urnNo: string;
  urnStatus: number | null;
  categoryName: string;
  manufacturerName: string;
  certifiedEois: Array<{ productId: number; eoiNo: string; productName: string }>;
};

const MANUFACTURER_VENDOR_VALIDATION_MESSAGE =
  "Source and Target URNs must belong to the same Manufacturer and Vendor.";

function parseOptionalNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const n = Number(value.trim());
    if (Number.isFinite(n)) return n;
  }
  return null;
}

const CERTIFIED_PRODUCTS_LIST_PATH = "/dashboard/products/certified";

function formatApiError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const base = formatAxiosApiError(err);
    const lower = base.toLowerCase();
    if (err.code === "ECONNABORTED" && lower.includes("timeout")) {
      return "The merge is taking longer than expected. Please wait for it to finish, then refresh the certified products list to verify the result.";
    }
    return mapMergeSpecificApiMessage(base);
  }

  const message = (err as { message?: string })?.message || "Request failed";
  return mapMergeSpecificApiMessage(String(message || "Request failed").trim());
}

function mapMergeSpecificApiMessage(normalized: string): string {
  if (!normalized) return "Request failed";

  const lower = normalized.toLowerCase();
  if (lower.includes("limit exceeded")) {
    return "Merge cannot be processed right now. Please verify the selected source/target URNs and try again.";
  }
  if (lower.includes("urnstatus 12") || lower.includes("active renewal urnstatus")) {
    return "The target URN already has an active renewal process.";
  }
  if (lower.startsWith("urn merge blocked:")) {
    return "Merge cannot be completed because one or more URN merge validations failed.";
  }
  if (lower.includes("source and target must belong to the same")) {
    return "Merge is only allowed for URNs of the same category and manufacturer.";
  }
  return normalized;
}

function normalizeMergeValidationMessage(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("manufacturer") || lower.includes("vendor")) {
    return MANUFACTURER_VENDOR_VALIDATION_MESSAGE;
  }
  return message;
}

function mergeValidationKey(blocker: { code?: string; message: string }): string {
  const normalizedMessage = normalizeMergeValidationMessage(blocker.message);
  if (normalizedMessage === MANUFACTURER_VENDOR_VALIDATION_MESSAGE) return "manufacturer-vendor";
  return `${blocker.code ?? ""}:${normalizedMessage}`.toLowerCase();
}

function isRenewalWorkflowStatus(status: number | null): boolean {
  if (status === null) return false;
  return status >= 12 && status <= 17;
}

export default function UrnMergeWizardPage() {
  const router = useRouter();
  const params = useParams();
  const rawUrn = params?.urn;
  const urnNo =
    typeof rawUrn === "string" ? decodeURIComponent(rawUrn) : Array.isArray(rawUrn) ? rawUrn[0] : "";

  const { can } = useModuleActions("products");

  const [source, setSource] = useState<SourceContext | null>(null);
  const [sourceLoading, setSourceLoading] = useState(true);
  const [sourceError, setSourceError] = useState<string | null>(null);

  const [targetUrnNo, setTargetUrnNo] = useState("");
  const [preview, setPreview] = useState<UrnMergePreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [confirmChecked, setConfirmChecked] = useState(false);
  const [executeLoading, setExecuteLoading] = useState(false);

  useEffect(() => {
    if (!urnNo.trim()) return;
    let cancelled = false;
    setSourceLoading(true);
    setSourceError(null);
    setSource(null);
    void (async () => {
      try {
        const { data } = await api.get<unknown>(adminProductDetailsByUrnPath(urnNo));
        if (cancelled) return;
        const rows = normalizeProductDetailsPayload(data);
        const urnStatus = parseOptionalNumber(rows[0]?.urnStatus ?? rows[0]?.product_details?.urnStatus);
        const categoryName = String(
          rows[0]?.category?.categoryName ?? (rows[0] as Record<string, unknown>)?.category_name ?? ""
        ).trim();
        const manufacturerName = String(rows[0]?.manufacturer?.manufacturerName ?? "").trim();
        const certifiedEois = rows
          .map((row) => ({
            productId: Number(row.product_details?.productId ?? 0),
            eoiNo: String(row.product_details?.eoiNo ?? "").trim(),
            productName: String(row.product_details?.productName ?? "").trim(),
            productStatus: parseOptionalNumber(row.product_details?.productStatus),
          }))
          .filter((row) => row.productStatus === 2 && Number.isFinite(row.productId) && row.productId > 0 && row.eoiNo);

        setSource({
          urnNo: urnNo.trim(),
          urnStatus,
          categoryName,
          manufacturerName,
          certifiedEois: certifiedEois.map((row) => ({
            productId: row.productId,
            eoiNo: row.eoiNo,
            productName: row.productName,
          })),
        });
      } catch (err: unknown) {
        if (!cancelled) setSourceError(formatApiError(err));
      } finally {
        if (!cancelled) setSourceLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [urnNo]);

  const blockedReason = useMemo(() => {
    if (!source) return null;
    if (isRenewalWorkflowStatus(source.urnStatus)) return "Merge is disabled while the URN is in renewal workflow.";
    if (source.certifiedEois.length === 0) return "This URN has no certified products to move.";
    if (!can("update")) return "You do not have permission to merge URNs.";
    return null;
  }, [source, can]);

  useEffect(() => {
    setPreview(null);
    setPreviewError(null);
    setConfirmChecked(false);
    const trimmedTarget = targetUrnNo.trim();
    if (!source?.urnNo || !trimmedTarget) return;
    if (blockedReason) return;
    if (trimmedTarget.toLowerCase() === source.urnNo.toLowerCase()) {
      setPreviewError("Target URN must be different from the source URN.");
      return;
    }

    let cancelled = false;
    const id = window.setTimeout(() => {
      setPreviewLoading(true);
      void fetchUrnMergePreview(source.urnNo, trimmedTarget)
        .then((data) => {
          if (cancelled) return;
          setPreview(data);
          setPreviewError(null);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setPreview(null);
          setPreviewError(normalizeMergeValidationMessage(formatApiError(err)));
        })
        .finally(() => {
          if (!cancelled) setPreviewLoading(false);
        });
    }, 450);

    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [source?.urnNo, targetUrnNo, blockedReason]);

  const canConfirm = Boolean(preview?.canMerge) && !previewLoading && !executeLoading;
  const canExecute = canConfirm && confirmChecked;
  const displayBlockers = useMemo(() => {
    const seen = new Set<string>();
    const out: UrnMergePreview["blockers"] = [];
    for (const blocker of preview?.blockers ?? []) {
      const normalized = normalizeMergeValidationMessage(blocker.message);
      const key = mergeValidationKey({ code: blocker.code, message: normalized });
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ ...blocker, message: normalized });
    }
    return out;
  }, [preview?.blockers]);

  const handleExecute = async () => {
    if (!source?.urnNo) return;
    const trimmedTarget = targetUrnNo.trim();
    if (!trimmedTarget) return;
    setExecuteLoading(true);
    try {
      const res = await executeUrnMerge({
        sourceUrnNo: source.urnNo,
        targetUrnNo: trimmedTarget,
        moveAllCertifiedEois: true,
        urnLevelStrategy: "fill_gaps_keep_target",
      });
      const movedCount = Array.isArray(res.movedProductIds) ? res.movedProductIds.length : 0;
      const successMessage =
        movedCount > 0
          ? `URN merge completed successfully. ${movedCount} product(s) moved to ${res.targetUrnNo}.`
          : "URN merge completed successfully.";
      setFlashToast({ type: "success", message: successMessage });
      router.replace(CERTIFIED_PRODUCTS_LIST_PATH);
    } catch (err: unknown) {
      toast.error(normalizeMergeValidationMessage(formatApiError(err)));
      setExecuteLoading(false);
    }
  };

  return (
    <div className="min-w-0 space-y-6 pb-10">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
            Merge into existing URN
          </h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Move all certified products from this URN into another URN in the same category.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push(`/dashboard/products/certified/urn/${encodeURIComponent(urnNo)}`)}
        >
          Back
        </Button>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Source URN</h2>
        {sourceLoading ? (
          <div className="pt-3 text-sm text-gray-500">Loading source details…</div>
        ) : sourceError ? (
          <div className="pt-3 text-sm text-amber-800">{sourceError}</div>
        ) : source ? (
          <div className="pt-3 space-y-2 text-sm text-gray-700 dark:text-gray-200">
            <div className="flex flex-wrap gap-x-6 gap-y-1">
              <div>
                <span className="text-gray-500 dark:text-gray-400">URN:</span> {source.urnNo}
              </div>
              <div>
                <span className="text-gray-500 dark:text-gray-400">Category:</span>{" "}
                {source.categoryName || "—"}
              </div>
              <div>
                <span className="text-gray-500 dark:text-gray-400">Manufacturer:</span>{" "}
                {source.manufacturerName || "—"}
              </div>
            </div>
            <div>
              <div className="text-gray-500 dark:text-gray-400">
                Certified EOIs to move ({source.certifiedEois.length})
              </div>
              <div className="mt-2 overflow-x-auto rounded-lg border border-gray-100 dark:border-gray-800">
                <table className="min-w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-600 dark:bg-gray-950 dark:text-gray-300">
                    <tr>
                      <th className="px-3 py-2">EOI</th>
                      <th className="px-3 py-2">Product</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {source.certifiedEois.map((row) => (
                      <tr key={row.productId} className="bg-white dark:bg-gray-900">
                        <td className="px-3 py-2">{row.eoiNo}</td>
                        <td className="px-3 py-2">{row.productName || "—"}</td>
                      </tr>
                    ))}
                    {source.certifiedEois.length === 0 ? (
                      <tr>
                        <td className="px-3 py-3 text-gray-500" colSpan={2}>
                          No certified products found.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                These certified products will move to the target URN.
              </p>
            </div>
          </div>
        ) : null}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Target URN</h2>
        {blockedReason ? (
          <div className="pt-3 text-sm text-amber-800">{blockedReason}</div>
        ) : (
          <div className="pt-3 space-y-3">
            <div>
              <label
                htmlFor="target-urn"
                className="block text-xs font-medium text-gray-600 dark:text-gray-300"
              >
                Enter target URN number
              </label>
              <input
                id="target-urn"
                value={targetUrnNo}
                onChange={(e) => setTargetUrnNo(e.target.value)}
                placeholder="e.g. URN-20260101010101"
                className="mt-1 h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:placeholder:text-gray-500 dark:focus:border-emerald-500 dark:focus:ring-emerald-500"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Target URN must be certified and in the same category.
              </p>
            </div>

            <div className="rounded-lg border border-gray-100 p-4 dark:border-gray-800">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                  Preview
                </div>
                {previewLoading ? (
                  <span className="text-xs text-gray-500">Loading…</span>
                ) : null}
              </div>

              {previewError ? <div className="mt-2 text-sm text-amber-800">{previewError}</div> : null}

              {preview ? (
                <div className="mt-3 space-y-3">
                  <div
                    className={`rounded-md px-3 py-2 text-sm font-medium ${
                      preview.canMerge
                        ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
                        : "border border-amber-200 bg-amber-50 text-amber-900"
                    }`}
                  >
                    {preview.canMerge ? "Ready to merge" : "Cannot merge"}
                  </div>

                  {displayBlockers.length ? (
                    <div>
                      <div className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                        Blockers
                      </div>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-700 dark:text-gray-200">
                        {displayBlockers.map((b) => (
                          <li key={`${b.code}-${b.message}`}>{b.message}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {preview.eoisToMove?.length ? (
                    <div>
                      <div className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                        EOIs to move ({preview.eoisToMove.length})
                      </div>
                      <div className="mt-2 overflow-x-auto rounded-lg border border-gray-100 dark:border-gray-800">
                        <table className="min-w-full text-left text-xs">
                          <thead className="bg-gray-50 text-gray-600 dark:bg-gray-950 dark:text-gray-300">
                            <tr>
                              <th className="px-3 py-2">EOI</th>
                              <th className="px-3 py-2">Product</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                            {preview.eoisToMove.map((row) => (
                              <tr key={row.productId} className="bg-white dark:bg-gray-900">
                                <td className="px-3 py-2">{row.eoiNo}</td>
                                <td className="px-3 py-2">{row.productName || "—"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="mt-2 text-sm text-gray-500">
                  Enter a target URN to preview the merge.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Confirm</h2>
        <div className="pt-3 space-y-4">
          <label className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-200">
            <input
              type="checkbox"
              className="mt-1"
              checked={confirmChecked}
              onChange={(e) => setConfirmChecked(e.target.checked)}
              disabled={!canConfirm}
            />
            <span>
              I understand certified EOIs will be moved to{" "}
              <span className="font-semibold">{targetUrnNo.trim() || "the target URN"}</span>.
            </span>
          </label>
          {executeLoading ? (
            <div
              className="rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/40 dark:text-blue-100"
              role="status"
              aria-live="polite"
            >
              Merging products into the target URN. Large URNs may take a few minutes — please
              keep this page open until the merge finishes.
            </div>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <Button disabled={!canExecute} onClick={() => void handleExecute()}>
              {executeLoading ? "Merging…" : "Merge URN"}
            </Button>
            {!previewLoading && preview && !preview.canMerge ? (
              <span className="text-xs text-amber-800">
                Resolve blockers before merging.
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

