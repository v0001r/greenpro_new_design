'use client';

import { useState } from 'react';
import { File } from 'lucide-react';
import { DocumentVersionHistory } from '@/components/urn/DocumentVersionHistory';
import type { DocumentStreamQuery } from '@/lib/documentStream';
import { resolveUrnDocumentUrl } from '@/lib/urnDocumentUrl';

export type ReadOnlyUrnAllDocumentsRow = {
  sectionLabel: string;
  subsectionLabel: string;
  eoiNo: string;
  previewUrl: string;
  originalName: string;
  storedName: string;
  streamQuery?: DocumentStreamQuery | null;
};

type ReadOnlyUrnAllDocumentsTableProps = {
  rows: ReadOnlyUrnAllDocumentsRow[];
  emptyLabel?: string;
};

function isProbablyImageFile(name: string, url: string): boolean {
  const n = name.toLowerCase();
  const u = url.toLowerCase();
  return /\.(png|jpe?g|gif|webp)$/i.test(n) || /\.(png|jpe?g|gif|webp)(\?|$)/i.test(u);
}

function DocPreviewCell({ previewUrl, originalName }: { previewUrl: string; originalName: string }) {
  const [broken, setBroken] = useState(false);
  if (!previewUrl) {
    return <span className="text-sm text-gray-400">—</span>;
  }
  const showImg = isProbablyImageFile(originalName, previewUrl) && !broken;
  if (showImg) {
    return (
      <a href={previewUrl} target="_blank" rel="noopener noreferrer" className="inline-block">
        <img
          src={previewUrl}
          alt=""
          className="max-h-20 max-w-[120px] rounded border border-gray-200 object-contain"
          onError={() => setBroken(true)}
        />
      </a>
    );
  }
  return (
    <a
      href={previewUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex max-w-full items-start gap-2 text-sm font-medium text-[#15803d] hover:underline"
    >
      <File className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
      <span className="min-w-0 break-words [overflow-wrap:anywhere]">{originalName || 'File'}</span>
    </a>
  );
}

export function ReadOnlyUrnAllDocumentsTable({
  rows,
  emptyLabel = 'No documents uploaded yet',
}: ReadOnlyUrnAllDocumentsTableProps) {
  const showHistory = rows.some((r) => r.streamQuery);

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200">
      <table className="w-full table-fixed">
        <thead className="sticky top-0 z-[1] bg-gray-50">
          <tr>
            <th className="w-[18%] p-3 text-left text-xs font-semibold text-gray-500">Section</th>
            <th className="w-[18%] p-3 text-left text-xs font-semibold text-gray-500">Subsection</th>
            <th className="w-[28%] p-3 text-left text-xs font-semibold text-gray-500">Document</th>
            {showHistory ? (
              <th className="w-[18%] p-3 text-left text-xs font-semibold text-gray-500">History</th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr className="border-t border-gray-100">
              <td className="p-6 text-center text-sm text-gray-500" colSpan={showHistory ? 4 : 3}>
                {emptyLabel}
              </td>
            </tr>
          ) : (
            rows.map((r, i) => (
              <tr
                key={`${r.sectionLabel}-${r.subsectionLabel}-${r.storedName}-${i}`}
                className="border-t border-gray-100"
              >
                <td className="p-3 align-top text-xs font-medium text-[#2d5a45]">{r.sectionLabel}</td>
                <td className="p-3 align-top text-xs text-gray-600">{r.subsectionLabel}</td>
                <td className="min-w-0 p-3 align-top">
                  <DocPreviewCell previewUrl={r.previewUrl} originalName={r.originalName} />
                </td>
                {showHistory ? (
                  <td className="min-w-0 p-3 align-top">
                    {r.streamQuery ? (
                      <DocumentVersionHistory
                        streamQuery={r.streamQuery}
                        resolveFileUrl={resolveUrnDocumentUrl}
                        observeVisibility
                      />
                    ) : (
                      <span className="text-sm text-gray-400">—</span>
                    )}
                  </td>
                ) : null}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
