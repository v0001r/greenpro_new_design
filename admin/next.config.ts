import type { NextConfig } from "next";
import { existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const adminDir = fileURLToPath(new URL(".", import.meta.url));
const repoRoot = path.resolve(adminDir, "..");

/** next may live in admin/ or be hoisted to the monorepo root (npm workspaces). */
function resolveTurbopackRoot(): string {
  const candidates = [adminDir, repoRoot];
  for (const dir of candidates) {
    if (existsSync(path.join(dir, "node_modules", "next", "package.json"))) {
      return dir;
    }
  }
  return adminDir;
}

const turbopackRoot = resolveTurbopackRoot();

/**
 * Public /vendor traffic is routed by the `proxy/` Vercel project (greenpro-portals), not here—avoids double proxies.
 */
const backendRaw =
  process.env.BACKEND_PROXY_TARGET ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://gp-backend-siab.onrender.com";
const backendOrigin = backendRaw.replace(/\/+$/, "").replace(/\/api$/i, "");

const nextConfig: NextConfig = {
  /** Also update `BASE_PATH` / `publicPath()` in `lib/publicPath.ts` (needed for `next/image` local src). */
  basePath: "/admin",
  // Monorepo hoists `next` to repo root; default inference wrongly picks `admin/app` (App Router dir).
  turbopack: {
    root: turbopackRoot,
  },
  serverExternalPackages: [
    "lightningcss",
    "lightningcss-darwin-arm64",
    "@tailwindcss/node",
    "@tailwindcss/postcss",
  ],
  experimental: {
    // Gallery multipart (many/large images) — no practical cap on proxied upload size.
    proxyClientMaxBodySize: "500mb",
  },

  async rewrites() {
    const dashboardShortcuts = [
      { source: "/category/:path*", destination: "/dashboard/category/:path*" },
      { source: "/sectors/:path*", destination: "/dashboard/sectors/:path*" },
      { source: "/manage-standards/:path*", destination: "/dashboard/manage-standards/:path*" },
      { source: "/vendors/:path*", destination: "/dashboard/vendors/:path*" },
      { source: "/products/:path*", destination: "/dashboard/products/:path*" },
      { source: "/payment-history/:path*", destination: "/dashboard/payment-history/:path*" },
      { source: "/audit-log", destination: "/dashboard/audit-log" },
      { source: "/events/:path*", destination: "/dashboard/events/:path*" },
      { source: "/summit", destination: "/dashboard/summit" },
      { source: "/summit/:path*", destination: "/dashboard/summit/:path*" },
      { source: "/contacts/:path*", destination: "/dashboard/contacts/:path*" },
      { source: "/subscribers/:path*", destination: "/dashboard/subscribers/:path*" },
      { source: "/banners/:path*", destination: "/dashboard/banners/:path*" },
      { source: "/team-management/:path*", destination: "/dashboard/team-management/:path*" },
      { source: "/articles", destination: "/dashboard/articles" },
      { source: "/case-studies/:path*", destination: "/dashboard/case-studies/:path*" },
      { source: "/gallery", destination: "/dashboard/gallery" },
      { source: "/roles", destination: "/dashboard/roles" },
      { source: "/roles/:path*", destination: "/dashboard/roles/:path*" },
      { source: "/profile/:path*", destination: "/dashboard/profile/:path*" },
      { source: "/change-password", destination: "/dashboard/change-password" },
      { source: "/change-password/:path*", destination: "/dashboard/change-password/:path*" },
      { source: "/notifications/:path*", destination: "/dashboard/notifications/:path*" },
      { source: "/settings/:path*", destination: "/dashboard/settings/:path*" },
      { source: "/product-exports/:path*", destination: "/dashboard/product-exports/:path*" },
    ];

    const apiAfterFiles = [
      { source: "/api/:path*", destination: `${backendOrigin}/api/:path*` },
      { source: "/renew/:path*", destination: `${backendOrigin}/renew/:path*` },
      /** basePath `/admin` — axios renew calls use `/admin/renew/*` via resolveClientApiUrl */
      { source: "/admin/renew/:path*", destination: `${backendOrigin}/renew/:path*` },
      /** Nest alias `GET /admin/renew/admin/details/:urn` → same backend handler as `/renew/admin/details/:urn` */
      { source: "/admin/renew/admin/:path*", destination: `${backendOrigin}/renew/admin/:path*` },
      { source: "/auth/:path*", destination: `${backendOrigin}/auth/:path*` },
      { source: "/gallery/list", destination: `${backendOrigin}/admin/gallery/list` },
      { source: "/gallery/create", destination: `${backendOrigin}/admin/gallery/create` },
      { source: "/gallery/:id/edit", destination: `${backendOrigin}/admin/gallery/:id/edit` },
      { source: "/gallery/edit/:id", destination: `${backendOrigin}/admin/gallery/edit/:id` },
      { source: "/gallery/:id/status", destination: `${backendOrigin}/admin/gallery/:id/status` },
      { source: "/gallery/status/:id", destination: `${backendOrigin}/admin/gallery/status/:id` },
      { source: "/gallery/:id/delete", destination: `${backendOrigin}/admin/gallery/:id/delete` },
      { source: "/gallery/:id", destination: `${backendOrigin}/admin/gallery/:id` },
      { source: "/articles/list", destination: `${backendOrigin}/admin/articles/list` },
      { source: "/articles/create", destination: `${backendOrigin}/admin/articles/create` },
      { source: "/articles/:id/edit", destination: `${backendOrigin}/admin/articles/:id/edit` },
      { source: "/articles/:id/status", destination: `${backendOrigin}/admin/articles/:id/status` },
      { source: "/articles/:id", destination: `${backendOrigin}/admin/articles/:id` },
      { source: "/team-member/list", destination: `${backendOrigin}/admin/team-member/list` },
      { source: "/team-member/create", destination: `${backendOrigin}/admin/team-member/create` },
      { source: "/team-member/edit", destination: `${backendOrigin}/admin/team-member/edit` },
      { source: "/team-member/delete", destination: `${backendOrigin}/admin/team-member/delete` },
      { source: "/team-member/:id", destination: `${backendOrigin}/admin/team-member/:id` },
      { source: "/categories/:path*", destination: `${backendOrigin}/categories/:path*` },
      { source: "/countries", destination: `${backendOrigin}/countries` },
      { source: "/countries/:path*", destination: `${backendOrigin}/countries/:path*` },
      { source: "/states", destination: `${backendOrigin}/states` },
      { source: "/states/:path*", destination: `${backendOrigin}/states/:path*` },
      { source: "/addCategory", destination: `${backendOrigin}/addCategory` },
      { source: "/product-registration/:path*", destination: `${backendOrigin}/product-registration/:path*` },
      { source: "/product/:path*", destination: `${backendOrigin}/product/:path*` },
      { source: "/products/:path*", destination: `${backendOrigin}/products/:path*` },
      { source: "/api/Admin/:path*", destination: `${backendOrigin}/api/Admin/:path*` },
      /**
       * Do NOT add `/Admin/:path*` — on Windows it case-matches `/admin/dashboard/**` and
       * proxies Next page navigations (e.g. renew quick-view) to Nest → JSON 404.
       * Legacy AdminController gallery: use `/api/Admin/:path*` or `/gallery/*` rewrites above.
       */
      {
        source: "/Admin/AdminController_listGallery",
        destination: `${backendOrigin}/Admin/AdminController_listGallery`,
      },
      { source: "/website/:path*", destination: `${backendOrigin}/website/:path*` },
      { source: "/payments/:path*", destination: `${backendOrigin}/payments/:path*` },
      { source: "/documents/:path*", destination: `${backendOrigin}/documents/:path*` },
      { source: "/uploads/:path*", destination: `${backendOrigin}/uploads/:path*` },
      { source: "/standards/:path*", destination: `${backendOrigin}/standards/:path*` },
    ];

    /**
     * Legacy `/admin/*` backend routes (axios). Must run in `fallback` so App Router pages
     * under `/admin/dashboard/**` (e.g. URN details) are not proxied to the API server.
     * Do not add a catch-all `/admin/:path*` in afterFiles — it breaks dynamic routes.
     */
    const adminApiFallback = [
      { source: "/admin/rbac/:path*", destination: `${backendOrigin}/admin/rbac/:path*` },
      { source: "/admin/events/:path*", destination: `${backendOrigin}/admin/events/:path*` },
      { source: "/admin/summits/:path*", destination: `${backendOrigin}/admin/summits/:path*` },
      { source: "/admin/team-member/:path*", destination: `${backendOrigin}/admin/team-member/:path*` },
      { source: "/admin/gallery/:path*", destination: `${backendOrigin}/admin/gallery/:path*` },
      { source: "/admin/articles/:path*", destination: `${backendOrigin}/admin/articles/:path*` },
      { source: "/admin/banner/:path*", destination: `${backendOrigin}/admin/banner/:path*` },
      { source: "/admin/contact/:path*", destination: `${backendOrigin}/admin/contact/:path*` },
      { source: "/admin/notifications/:path*", destination: `${backendOrigin}/admin/notifications/:path*` },
      { source: "/admin/newsletter/:path*", destination: `${backendOrigin}/admin/newsletter/:path*` },
      { source: "/admin/change-password", destination: `${backendOrigin}/admin/change-password` },
      { source: "/admin/change-password/:path*", destination: `${backendOrigin}/admin/change-password/:path*` },
      { source: "/admin/dashboard/metrics", destination: `${backendOrigin}/admin/dashboard/metrics` },
      { source: "/admin/vendor-user/:path*", destination: `${backendOrigin}/admin/vendor-user/:path*` },
    ];

    return {
      afterFiles: [...dashboardShortcuts, ...apiAfterFiles],
      fallback: adminApiFallback,
    };
  },
};

export default nextConfig;