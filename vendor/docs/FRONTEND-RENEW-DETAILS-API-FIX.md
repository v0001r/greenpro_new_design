# Frontend fix: Renew details API (vendor)

Full guide: [`../admin/docs/FRONTEND-RENEW-DETAILS-API-FIX.md`](../admin/docs/FRONTEND-RENEW-DETAILS-API-FIX.md)

Implementation: all renew calls use `resolveRenewApiUrl()` → `http://localhost:3000/renew/...` in dev (never port 3001).
