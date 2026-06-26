# GreenPro hostname router (Vercel)

Single custom domain (e.g. `greenpro.com`) forwards to two existing Next.js deployments. **Do not** attach that domain to the admin or vendor projects—only to the **greenpro-portals** (router) project.

**Use the `router/` app instead of this folder for production.** It is a tiny Next.js project that applies **external rewrites** correctly on Vercel. The `proxy/vercel.json` approach often **404s** for `/admin` on a static deployment. Deploy **greenpro-portals** with **Root Directory = `router`** (or `cd router && vercel --prod`).

## Before deploy

1. Edit `vercel.json` and replace the two `destination` origins with your current admin and vendor production URLs (no trailing slash on the hostname).
2. Deploy **admin** and **vendor** as today; they keep their own `*.vercel.app` URLs for direct access and for these rewrites.

## Vercel project settings

- **Root Directory:** `proxy` (from monorepo root).
- **Framework preset:** Other / static, or let Vercel detect (static `public/` is enough).
- **Domain:** add `greenpro.com` (and `www` if needed) **only** here.

## How routing works

- Requests to `https://greenpro.com/admin` and `https://greenpro.com/admin/...` are rewritten to the admin deployment, **keeping the `/admin` prefix** so `basePath: "/admin"` still matches.
- Same for `/vendor/...` and `basePath: "/vendor"`.
- Next assets stay separated: `/admin/_next/...` vs `/vendor/_next/...`—no filename collisions.

## Limitations

- The admin app **does not** proxy `/vendor` anymore; routing is **only** through this project’s `vercel.json`. Do **not** set `VENDOR_APP_ORIGIN` on the admin deployment.
- **`vercel.json` cannot read environment variables** for `destination` URLs. When a deployment URL changes, update this file (or generate it in CI).
- **Canonical URLs:** set each app’s `NEXT_PUBLIC_*` (and any “site URL”) to `https://greenpro.com` so links and OAuth redirects are not stuck on `*.vercel.app`.
- **Cookies:** if cookies were scoped to `*.vercel.app`, reconfigure for `Domain=.greenpro.com` (or host-only) on the backend / app as needed.
- **Preview deployments:** this router always points at the **production** admin/vendor URLs unless you maintain separate router projects or generated config per branch.
