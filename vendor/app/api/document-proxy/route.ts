import { NextRequest, NextResponse } from 'next/server';
import {
  fetchVendorDocumentUpstream,
  resolveVendorDocumentProxyAttempts,
} from '@/lib/vendorDocumentProxy';

export async function GET(req: NextRequest) {
  const requested = req.nextUrl.searchParams.get('url') ?? '';
  const attempts = resolveVendorDocumentProxyAttempts(requested);
  if (!attempts?.length) {
    return NextResponse.json({ message: 'Invalid document URL' }, { status: 400 });
  }

  const upstream = await fetchVendorDocumentUpstream(req, attempts);
  if (!upstream.ok) {
    const body = await upstream.text();
    try {
      return NextResponse.json(JSON.parse(body), { status: upstream.status });
    } catch {
      return NextResponse.json({ message: 'Failed to fetch document' }, { status: upstream.status });
    }
  }

  const arrayBuffer = await upstream.arrayBuffer();
  const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
  const filename = req.nextUrl.searchParams.get('filename')?.trim();
  const responseHeaders: Record<string, string> = {
    'Content-Type': contentType,
    'Cache-Control': 'no-store',
  };
  if (filename) {
    const safe = filename.replace(/["\r\n]/g, '');
    responseHeaders['Content-Disposition'] = `attachment; filename="${safe}"`;
  }

  return new NextResponse(arrayBuffer, {
    status: 200,
    headers: responseHeaders,
  });
}
