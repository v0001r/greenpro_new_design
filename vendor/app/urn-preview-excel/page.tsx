'use client';

import Cookies from 'js-cookie';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { getBackendApiOrigin, getPublicApiBaseUrl } from '@/lib/apiEnv';

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function allowedDocumentHosts(): Set<string> {
  const hosts = new Set<string>();
  for (const base of [getBackendApiOrigin(), getPublicApiBaseUrl()]) {
    try {
      if (base.startsWith('http://') || base.startsWith('https://')) {
        hosts.add(new URL(base).hostname);
      }
    } catch {
      /* skip */
    }
  }
  return hosts;
}

function isAllowedDocumentUrl(u: string): boolean {
  try {
    const parsed = new URL(u);
    return allowedDocumentHosts().has(parsed.hostname);
  } catch {
    return false;
  }
}

function UrnPreviewExcelInner() {
  const searchParams = useSearchParams();
  const u = searchParams.get('u')?.trim() ?? '';
  const title = searchParams.get('n')?.trim() || 'Spreadsheet';

  const [error, setError] = useState<string | null>(null);
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    if (!u) {
      setError('Missing document link.');
      return;
    }
    if (!isAllowedDocumentUrl(u)) {
      setError('Invalid document link.');
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const token = Cookies.get('accessToken');
        const res = await fetch(u, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) {
          if (!cancelled) setError(`Could not load file (HTTP ${res.status}).`);
          return;
        }
        const buf = await res.arrayBuffer();
        const XLSX = await import('xlsx');
        const wb = XLSX.read(buf, { type: 'array' });
        const sheetName = wb.SheetNames[0];
        if (!sheetName) {
          if (!cancelled) setError('This workbook has no sheets.');
          return;
        }
        const sheet = wb.Sheets[sheetName];
        const table = XLSX.utils.sheet_to_html(sheet, { id: 'preview-sheet', editable: false });
        const styles = `<style>
          body{font-family:system-ui,Segoe UI,sans-serif;margin:16px;background:#f9fafb;color:#111827}
          h1{font-size:18px;font-weight:600;margin:0 0 12px}
          table{border-collapse:collapse;background:#fff;max-width:100%}
          td,th{border:1px solid #e5e7eb;padding:6px 10px;font-size:13px}
          th{background:#f3f4f6;font-weight:600;text-align:left}
        </style>`;
        if (!cancelled) {
          setHtml(`${styles}<h1>${escapeHtml(title)}</h1><p class="text-sm text-gray-600 mb-3">${escapeHtml(sheetName)}</p>${table}`);
        }
      } catch {
        if (!cancelled) setError('Could not read this spreadsheet.');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [u, title]);

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <p className="text-red-700">{error}</p>
      </div>
    );
  }

  if (!html) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <p className="text-gray-600">Loading spreadsheet…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-auto bg-gray-50 p-4">
      <div className="mx-auto max-w-[1600px] rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        {/* eslint-disable-next-line react/no-danger */}
        <div dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </div>
  );
}

export default function UrnPreviewExcelPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 p-8">
          <p className="text-gray-600">Loading…</p>
        </div>
      }
    >
      <UrnPreviewExcelInner />
    </Suspense>
  );
}
