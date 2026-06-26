import { NextRequest, NextResponse } from "next/server";

function getBackendOrigin(): string {
  const raw =
    process.env.BACKEND_PROXY_TARGET ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "";
  const trimmed = raw.replace(/\/+$/, "");
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.replace(/\/api$/i, "");
  }
  return "";
}

function isAllowedCdnHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return h.endsWith(".cloudfront.net") || h.endsWith(".amazonaws.com") || h === "s3.amazonaws.com";
}

function isBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === "localhost" || h === "127.0.0.1" || h === "0.0.0.0" || h === "::1") return true;
  if (h.endsWith(".local")) return true;
  // Basic link-local / metadata
  if (h === "169.254.169.254") return true;
  return false;
}

/** Must look like a stored upload (defence-in-depth for open proxy). */
function pathLooksLikeUpload(pathname: string): boolean {
  return /\/uploads\//i.test(pathname);
}

type ResolveResult = { target: string; forwardAuth: boolean } | null;

function resolveZipProxyTarget(inputUrl: string): ResolveResult {
  const raw = inputUrl.trim();
  if (!raw) return null;

  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw);
      if (!["http:", "https:"].includes(parsed.protocol)) return null;
      if (isBlockedHost(parsed.hostname)) return null;
      if (!pathLooksLikeUpload(parsed.pathname)) return null;

      if (isAllowedCdnHost(parsed.hostname)) {
        return { target: parsed.toString(), forwardAuth: false };
      }

      const backendOrigin = getBackendOrigin();
      if (!backendOrigin) return null;
      try {
        const bo = new URL(backendOrigin);
        if (parsed.origin === bo.origin) {
          return { target: parsed.toString(), forwardAuth: true };
        }
      } catch {
        return null;
      }
      return null;
    } catch {
      return null;
    }
  }

  const path = raw.startsWith("/") ? raw : `/${raw}`;
  if (!path.startsWith("/uploads/")) return null;
  const backendOrigin = getBackendOrigin();
  if (!backendOrigin) return null;
  return { target: `${backendOrigin}${path}`, forwardAuth: true };
}

/**
 * Same-origin proxy for ZIP builder: browser fetches CloudFront/S3/API file bytes through
 * the Next server so CloudFront bucket CORS is not required. SSRF-safe allowlist above.
 */
export async function GET(req: NextRequest) {
  const requested = req.nextUrl.searchParams.get("url") ?? "";
  const resolved = resolveZipProxyTarget(requested);
  if (!resolved) {
    return NextResponse.json({ message: "Invalid or disallowed file URL" }, { status: 400 });
  }

  const headers: HeadersInit = {};
  if (resolved.forwardAuth) {
    const auth = req.headers.get("authorization");
    if (auth) headers.Authorization = auth;
  }

  try {
    const res = await fetch(resolved.target, {
      method: "GET",
      headers,
      cache: "no-store",
    });
    if (!res.ok) {
      return NextResponse.json(
        { message: `Upstream responded ${res.status}` },
        { status: res.status >= 500 ? 502 : res.status }
      );
    }
    const arrayBuffer = await res.arrayBuffer();
    const contentType =
      res.headers.get("content-type") ||
      "application/octet-stream";
    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ message: "Failed to fetch file" }, { status: 502 });
  }
}
