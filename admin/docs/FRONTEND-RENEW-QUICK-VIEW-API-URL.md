# Admin frontend: Renew quick-view API URL

**App:** `greenpro-portals/admin` (port `3004`)

## Symptom

Nest log: `404 Cannot GET /Admin/dashboard/products/renew/urn/URN-.../quick-view` (sometimes with `?_rsc=...`).

## Cause

- `?_rsc=` = Next.js **page** navigation (port **3004**), not renew data API.
- Renew data must use **`GET /renew/admin/quick-view/{urnNo}`** on the API (port **3000** or `/admin/renew/*` proxy on **3004**).
- Never call `/dashboard/products/renew/urn/.../quick-view` as an API path.
- **`next.config.ts` had `/Admin/:path*` → backend** — on Windows this proxied **`/admin/dashboard/**` page URLs** to Nest (JSON 404). Removed; use `nextAdminRoute()` for `Link`/`router.push` (not `adminPath()`).

## Env

```env
NEXT_PUBLIC_API_URL=http://localhost:3000
```

## Code (use these helpers)

| Helper | File |
|--------|------|
| `renewAdminQuickViewUrl(urnNo, renewalCycleId?)` | `admin/lib/renew/renewAdminApiUrls.ts` |
| `getAdminRenewQuickView(urnNo, renewalCycleId?)` | `admin/lib/renew/renewQuickView.service.ts` |
| `resolveRenewApiUrl('/renew/...')` | `admin/lib/renew/resolveRenewApiUrl.ts` |

Axios interceptor normalizes relative `/renew/*` paths and **throws** if a request URL contains `/dashboard/products/renew/urn/`.

## Checklist

- [ ] Network → quick-view XHR starts with `http://localhost:3000/renew/admin/quick-view/` **or** `http://localhost:3004/admin/renew/admin/quick-view/` (proxy)
- [ ] No `localhost:3000/Admin/dashboard/products/renew/...`
- [ ] `renewalCycleId` query param when cycle 2+ is active
- [ ] Payment POST/PATCH include `renewalCycleId`

Backend: `BACKEND-RENEW-PAYMENTS-DOCUMENTS-BY-CYCLE.md`, `BACKEND-RENEW-TEST-VALIDITY-DATE.md`
