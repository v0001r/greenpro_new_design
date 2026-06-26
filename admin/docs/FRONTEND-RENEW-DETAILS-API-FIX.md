# Frontend fix: Renew details API (vendor + admin)

See implementation: `resolveRenewApiUrl` in `vendor/lib/renew/` and `admin/lib/renew/`.

**Symptom:** Orange banner — renew details failed (CORS / network).

**Root cause:** Request hit Next.js UI port (`3001` / `3004`) or `/api/renew/...` instead of `http://localhost:3000/renew/...`.

**Fix:** All renew HTTP calls use `resolveRenewApiUrl()` → absolute API origin, same as working quick-view pattern.

Full backend spec: [`BACKEND-RENEW-URN-DETAILS-AND-PERFORMANCE.md`](./BACKEND-RENEW-URN-DETAILS-AND-PERFORMANCE.md)
