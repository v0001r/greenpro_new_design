import {
  buildCertificatePdfBytes,
  certificatePdfFileName,
  parseCertificatePdfSearchParams,
} from '@/lib/vendorCertificatePdf';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const fields = parseCertificatePdfSearchParams(url.searchParams);
  const pdfBytes = await buildCertificatePdfBytes(fields);
  const buf = new Uint8Array(pdfBytes).buffer;

  return new Response(buf, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${certificatePdfFileName(fields)}"`,
      'Cache-Control': 'no-store',
    },
  });
}
