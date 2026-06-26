import { NextRequest, NextResponse } from "next/server";

function getBackendOrigin(): string {
  const raw =
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.BACKEND_PROXY_TARGET ||
    "";
  const trimmed = raw.replace(/\/+$/, "");
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.replace(/\/api$/i, "");
  }
  return "";
}

function resolveTargetUrl(inputUrl: string): string | null {
  const raw = inputUrl.trim();
  if (!raw) return null;

  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw);
      if (!parsed.pathname.startsWith("/uploads/")) return null;
      return parsed.toString();
    } catch {
      return null;
    }
  }

  const normalizedPath = raw.startsWith("/") ? raw : `/${raw}`;
  if (!normalizedPath.startsWith("/uploads/")) return null;
  const backendOrigin = getBackendOrigin();
  if (!backendOrigin) return null;
  return `${backendOrigin}${normalizedPath}`;
}

export async function GET(req: NextRequest) {
  const requested = req.nextUrl.searchParams.get("url") ?? "";
  const target = resolveTargetUrl(requested);
  if (!target) {
    return NextResponse.json({ message: "Invalid PDF URL" }, { status: 400 });
  }

  try {
    const res = await fetch(target, { method: "GET", cache: "no-store" });
    if (!res.ok) {
      return NextResponse.json(
        { message: `Upstream responded ${res.status}` },
        { status: res.status }
      );
    }
    const arrayBuffer = await res.arrayBuffer();
    const contentType = res.headers.get("content-type") || "application/pdf";
    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ message: "Failed to fetch PDF" }, { status: 502 });
  }
}

