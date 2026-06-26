"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Clock, Download, Loader2, X } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/Button";
import { downloadDocumentVersionHistoryAsZip } from "@/lib/downloadUrnDocumentsZip";
import {
  getDocumentHistory,
  getLatestDocumentMetadata,
  filterVisibleDocumentHistoryVersions,
  type DocumentHistoryData,
  type DocumentVersionEntry,
} from "@/lib/documentHistory";
import type { DocumentStreamQuery } from "@/lib/documentStream";
import { isDocumentVersionBadgeEnabled } from "@/lib/documentVersionFeature";

function formatHistoryDate(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return iso;
  return d.toLocaleString();
}

function versionFileLabel(entry: DocumentVersionEntry): string {
  return (entry.originalName || entry.storedName || "").trim() || "—";
}

type DocumentVersionHistoryProps = {
  streamQuery: DocumentStreamQuery | null;
  resolveFileUrl: (filePath: string) => string;
  className?: string;
  observeVisibility?: boolean;
};

export function DocumentVersionHistory({
  streamQuery,
  resolveFileUrl,
  className = "",
  observeVisibility = false,
}: DocumentVersionHistoryProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<DocumentHistoryData | null>(null);
  const [badgeVersion, setBadgeVersion] = useState<number | null>(null);
  const [visible, setVisible] = useState(!observeVisibility);
  const [zipLoading, setZipLoading] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!observeVisibility || !streamQuery) return;
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setVisible(true);
      },
      { rootMargin: "80px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [observeVisibility, streamQuery]);

  useEffect(() => {
    if (!streamQuery || !visible || !isDocumentVersionBadgeEnabled()) return;
    let cancelled = false;
    void getLatestDocumentMetadata(streamQuery).then((meta) => {
      if (cancelled) return;
      const n = Number(meta?.latestVersionNo ?? 0);
      setBadgeVersion(Number.isFinite(n) && n > 0 ? n : null);
    });
    return () => {
      cancelled = true;
    };
  }, [streamQuery, visible]);

  const openHistory = useCallback(async () => {
    if (!streamQuery) return;
    setOpen(true);
    setLoading(true);
    setHistory(null);
    try {
      const [data, meta] = await Promise.all([
        getDocumentHistory(streamQuery),
        isDocumentVersionBadgeEnabled() ? Promise.resolve(null) : getLatestDocumentMetadata(streamQuery),
      ]);
      setHistory(data);
      if (meta) {
        const n = Number(meta.latestVersionNo ?? 0);
        if (Number.isFinite(n) && n > 0) setBadgeVersion(n);
      }
    } finally {
      setLoading(false);
    }
  }, [streamQuery]);

  const versions = useMemo(
    () =>
      filterVisibleDocumentHistoryVersions(
        history?.versions ?? [],
        history?.stream?.isDeleted,
      ),
    [history],
  );

  const downloadableVersions = useMemo(
    () =>
      versions.filter((entry) => {
        const path = (entry.filePath || "").trim();
        return path && entry.action !== "deleted";
      }),
    [versions],
  );

  const zipBaseName = useMemo(() => {
    if (!streamQuery) return "document-versions";
    const parts = [
      streamQuery.urnNo,
      streamQuery.sectionKey,
      streamQuery.slotKey,
      streamQuery.subsectionKey,
    ]
      .map((part) => String(part ?? "").trim())
      .filter(Boolean);
    return parts.join("_") || "document-versions";
  }, [streamQuery]);

  const handleDownloadAllVersionsZip = useCallback(async () => {
    if (zipLoading || downloadableVersions.length === 0) return;
    setZipLoading(true);
    try {
      const { added, failed } = await downloadDocumentVersionHistoryAsZip(
        versions,
        resolveFileUrl,
        zipBaseName,
      );
      if (failed > 0) {
        toast.success(`Downloaded ${added} file version(s). ${failed} could not be included in the ZIP.`);
      } else {
        toast.success(`Downloaded ${added} file version(s) as ZIP (v1, v2, … folders).`);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not download version history ZIP.");
    } finally {
      setZipLoading(false);
    }
  }, [zipLoading, downloadableVersions.length, versions, resolveFileUrl, zipBaseName]);

  if (!streamQuery) return null;

  return (
    <>
      <div ref={rootRef} className={`inline-flex items-center gap-1.5 ${className}`}>
        {badgeVersion != null ? (
          <span
            className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-600 dark:bg-gray-800 dark:text-gray-300"
            title={`Version ${badgeVersion}`}
          >
            v{badgeVersion}
          </span>
        ) : null}
        <button
          type="button"
          onClick={() => void openHistory()}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#28a745] hover:underline dark:text-emerald-400"
        >
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden />
          History
        </button>
      </div>

      {open ? (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="document-history-title"
          onClick={() => setOpen(false)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg bg-white shadow-xl dark:bg-gray-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-5 py-3 dark:border-gray-700">
              <h2 id="document-history-title" className="text-base font-semibold text-gray-900 dark:text-gray-100">
                Document history
              </h2>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  disabled={zipLoading || loading || downloadableVersions.length === 0}
                  onClick={() => void handleDownloadAllVersionsZip()}
                >
                  {zipLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  Download all (ZIP)
                </Button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-800 dark:hover:bg-gray-800"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-auto p-5">
              {loading ? (
                <div className="flex items-center justify-center gap-2 py-12 text-sm text-gray-500">
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                  Loading history…
                </div>
              ) : versions.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-500">No version history yet</p>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:border-gray-700">
                      <th className="pb-2 pr-3">Date</th>
                      <th className="pb-2">File</th>
                    </tr>
                  </thead>
                  <tbody>
                    {versions.map((v) => {
                      const path = (v.filePath || "").trim();
                      const label = versionFileLabel(v);
                      const isDeleted = v.action === "deleted" || !path;
                      return (
                        <tr key={v.versionNo} className="border-t border-gray-100 dark:border-gray-800">
                          <td className="py-2.5 pr-3 whitespace-nowrap text-gray-600 dark:text-gray-400">
                            {formatHistoryDate(v.createdAt)}
                          </td>
                          <td className="min-w-0 break-words py-2.5 [overflow-wrap:anywhere]">
                            {isDeleted ? (
                              <span className="text-gray-400">—</span>
                            ) : (
                              <a
                                href={resolveFileUrl(path)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-medium text-[#28a745] hover:underline dark:text-emerald-400"
                              >
                                {label}
                              </a>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
