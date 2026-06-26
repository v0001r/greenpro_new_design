# greenpro-router

Minimal Next.js app whose only job is to **rewrite** `/admin` and `/vendor` to your two real deployments. Use this as the **greenpro-portals** Vercel project (not the static `vercel.json` at repo root—static hosts often do not apply external rewrites reliably).

## Deploy

```bash
cd router
npm install
vercel --prod
```

Or in Vercel: **Root Directory** = `router`.

## Environment (optional)

| Variable        | Example                              |
|----------------|--------------------------------------|
| `ADMIN_ORIGIN` | `https://admin-nine-beta-48.vercel.app` |
| `VENDOR_ORIGIN` | `https://vendor-five-zeta.vercel.app` |

Defaults match the current `*.vercel.app` aliases if unset.

## Local

```bash
cd router && npm install && npm run dev
```

Open http://localhost:3005/admin/ (admin and vendor apps must be reachable at the origins above).
