import { NextRequest, NextResponse } from 'next/server';
import { getBackendApiOrigin } from '@/lib/apiEnv';

const BACKEND_REQUESTS_PATH = '/api/vendor/requests';

function backendUrl(): string {
  const origin = getBackendApiOrigin().replace(/\/+$/, '');
  return `${origin}${BACKEND_REQUESTS_PATH}`;
}

function buildForwardHeaders(req: NextRequest): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const auth = req.headers.get('authorization');
  if (auth) headers.Authorization = auth;
  return headers;
}

export async function GET(req: NextRequest) {
  try {
    const upstream = await fetch(backendUrl(), {
      method: 'GET',
      cache: 'no-store',
      headers: buildForwardHeaders(req),
    });
    const text = await upstream.text();
    return new NextResponse(text, {
      status: upstream.status,
      headers: {
        'Content-Type': upstream.headers.get('content-type') || 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json({ message: 'Failed to fetch requests' }, { status: 502 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    const upstream = await fetch(backendUrl(), {
      method: 'POST',
      cache: 'no-store',
      headers: buildForwardHeaders(req),
      body,
    });
    const text = await upstream.text();
    return new NextResponse(text, {
      status: upstream.status,
      headers: {
        'Content-Type': upstream.headers.get('content-type') || 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json({ message: 'Failed to submit request' }, { status: 502 });
  }
}
