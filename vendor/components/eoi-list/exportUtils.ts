import * as XLSX from 'xlsx';

export type EOIExportRow = {
  urnNo: string;
  eoiNo: string;
  productName: string;
  category: string;
  units: number;
  status: string;
};

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportCSV(rows: EOIExportRow[], filename: string) {
  const headers: (keyof EOIExportRow)[] = ['urnNo', 'eoiNo', 'productName', 'category', 'units', 'status'];
  const headerLabel: Record<keyof EOIExportRow, string> = {
    urnNo: 'URN Number',
    eoiNo: 'EOI Number',
    productName: 'Product Name',
    category: 'Category',
    units: 'Units',
    status: 'Status',
  };
  const escape = (v: unknown) => {
    const s = String(v ?? '');
    const needsQuotes = /[",\n]/.test(s);
    const escaped = s.replace(/"/g, '""');
    return needsQuotes ? `"${escaped}"` : escaped;
  };

  const csv = [
    headers.map((h) => escape(headerLabel[h])).join(','),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
  ].join('\n');

  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), filename);
}

export function exportExcel(rows: EOIExportRow[], filename: string) {
  const ordered = rows.map((r) => ({
    'URN Number': r.urnNo,
    'EOI Number': r.eoiNo,
    'Product Name': r.productName,
    Category: r.category,
    Units: r.units,
    Status: r.status,
  }));
  const ws = XLSX.utils.json_to_sheet(ordered);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'EOI List');
  XLSX.writeFile(wb, filename);
}

export function exportPDFViaPrint(rows: EOIExportRow[], title: string) {
  const win = window.open('', '_blank', 'noopener,noreferrer');
  if (!win) return;

  const th = (s: string) => `<th style="text-align:left;padding:10px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#374151;">${s}</th>`;
  const td = (s: string) => `<td style="padding:10px;border-bottom:1px solid #f3f4f6;font-size:12px;color:#111827;">${s}</td>`;

  const html = `
    <html>
      <head>
        <title>${title}</title>
        <meta charset="utf-8" />
      </head>
      <body style="font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial; padding: 24px;">
        <h2 style="margin:0 0 12px 0;color:#111827;">${title}</h2>
        <p style="margin:0 0 18px 0;color:#6b7280;font-size:12px;">Generated on ${new Date().toLocaleString()}</p>
        <table style="width:100%;border-collapse:collapse;">
          <thead>
            <tr>
              ${th('URN Number')}
              ${th('EOI Number')}
              ${th('Product Name')}
              ${th('Category')}
              ${th('Units')}
              ${th('Status')}
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (r) => `
                  <tr>
                    ${td(r.urnNo)}
                    ${td(r.eoiNo)}
                    ${td(r.productName)}
                    ${td(r.category)}
                    ${td(String(r.units))}
                    ${td(r.status)}
                  </tr>
                `
              )
              .join('')}
          </tbody>
        </table>
        <script>
          window.onload = () => { window.print(); };
        </script>
      </body>
    </html>
  `;

  win.document.open();
  win.document.write(html);
  win.document.close();
}
