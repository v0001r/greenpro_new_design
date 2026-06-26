# Backend prompt: Fix admin renew “Network Error” — `GET /renew/admin/details/:urnNo`

**Symptom (admin UI):** Yellow banner on Renew Process pages:

> Renew details unreachable (Network Error). Request: … `/admin/renew/admin/details/URN-…`

Quick View may still show payment/activity data from **`GET /renew/admin/quick-view/:urnNo`**, but process tabs stay empty because **details** never loads.

**Test URN:** `URN-20260528142848`  
**Test cycle:** `6a1edd713ec5008b997aca94`

---

## 1. Is this backend or frontend?

| Check | Result |
|-------|--------|
| Admin UI on `http://localhost:3004`, proxy `GET /admin/renew/admin/details/{urn}` | Should forward to Nest `GET /renew/admin/details/{urn}` |
| Local Nest on port **3000** with route implemented | Returns **401** without JWT (route **exists**) |
| `https://gp-backend-siab.onrender.com/renew/admin/details/{urn}` (no auth) | Returns **404** — **route not deployed** on that host |

**Conclusion:** Local dev “Network Error” is usually **wrong API host in `.env`**, **Nest not running**, or **proxy target mismatch**. Production/staging needs the **details endpoint implemented and deployed**, not only quick-view.

---

## 2. Required endpoints (admin renew process)

Implement and deploy on the **same Nest app** as vendor renew (root-mounted `/renew/*`, not under `/api/renew/*`).

| Priority | Method | Path | Auth | Purpose |
|----------|--------|------|------|---------|
| **P0** | `GET` | `/renew/admin/details/:urnNo` | Admin JWT | Full joined renew payload for all process tabs (mirror cert admin details) |
| **P0** | `GET` | `/renew/admin/quick-view/:urnNo` | Admin JWT | Already used by Quick View — keep in sync with details |
| P1 | `GET` | `/renew/process-product-performance/:urnNo` | Admin JWT | Optional section GET; must match details when present |
| P1 | `POST` | `/renew/process-product-performance` | Admin JWT | Vendor/admin saves (already used) |
| P1 | `GET` | `/renew/process-manufacturing/:urnNo` | Admin JWT | Section GET |
| P1 | `POST` | `/renew/process-manufacturing` | Admin JWT | Section POST |
| P1 | `GET` | `/renew/process-waste-management/:urnNo` | Admin JWT | Section GET |
| P1 | `POST` | `/renew/process-waste-management` | Admin JWT | Section POST |
| P1 | `GET` | `/renew/process-innovation/:urnNo` | Admin JWT | Section GET |
| P1 | `POST` | `/renew/process-innovation` | Admin JWT | Section POST |

**Vendor mirror (same join logic, vendor JWT):**

| Method | Path |
|--------|------|
| `GET` | `/renew/details/:urnNo` |

Full field-level spec: [`BACKEND-RENEW-URN-DETAILS-AND-PERFORMANCE.md`](./BACKEND-RENEW-URN-DETAILS-AND-PERFORMANCE.md)

---

## 3. `GET /renew/admin/details/:urnNo` — contract

### Query

| Param | Required | Notes |
|-------|----------|--------|
| `urnNo` | Yes | Path param, e.g. `URN-20260528142848` |
| `renewalCycleId` | Recommended | Active cycle; resolve from renew context if omitted |

### Auth

- Header: `Authorization: Bearer <admin_access_token>`
- Same guard as other `/renew/admin/*` routes.
- **401** if missing/invalid (not connection reset).

### Response `200`

Same envelope as `GET /api/admin/products/details/:urnNo` (cert), but data from **`process_renew_*`** collections scoped by `urnNo` + `renewalCycleId`:

```json
{
  "success": true,
  "data": [
    {
      "product_details": { "eoiNo": "...", "productName": "...", "productStatus": 2 },
      "category": { "categoryName": "..." },
      "manufacturer": { "manufacturerName": "...", "_id": "..." },
      "plants": [],
      "product_performance": {
        "testReports": [
          { "productName": "...", "testReportFileName": "..." }
        ]
      },
      "product_performance_documents": [],
      "process_manufacturing": {
        "beyondTheFenceInitiatives": "..."
      },
      "process_manufacturing_documents": [],
      "process_waste_management": {
        "wmImplementationDetails": "..."
      },
      "process_waste_management_documents": [],
      "process_innovation": {
        "innovationImplementationDetails": "..."
      },
      "process_innovation_documents": [],
      "all_renew_product_documents": []
    }
  ],
  "product_details_list": [],
  "renewContext": {
    "urnNo": "URN-20260528142848",
    "urnStatus": 15,
    "productRenewStatus": 1,
    "vendorId": "...",
    "manufacturerId": "...",
    "renewalCycleId": "6a1edd713ec5008b997aca94",
    "activeRenewalCycle": { "id": "6a1edd713ec5008b997aca94", "cycleNo": 1 }
  },
  "urnContext": {}
}
```

### Errors

| Case | HTTP |
|------|------|
| URN not found | **404** `{ "success": false, "message": "..." }` |
| No active renewal cycle | **404** or **400** with clear message |
| Unauthenticated | **401** |
| Server error | **500** with message (avoid hanging >15s — admin axios timeout) |

### Must NOT

- Return cert `product_performance` / `process_manufacturing` from initial certification tables for renew UI.
- Mount only under `/api/renew/...` if frontend calls `/renew/...` on API root.
- Return **404** on production for a route that works on local (deploy gap).

---

## 4. Implementation steps (backend)

1. Copy the service used by **`GET /api/admin/products/details/:urnNo`** (aggregation/join).
2. Add **`getRenewUrnDetails(urnNo, renewalCycleId, role: 'admin' | 'vendor')`**:
   - Filter `process_renew_product_performance`, `process_renew_manufacturing`, `process_renew_waste_management`, `process_renew_innovation`, renew document collections by **`urnNo` + `renewalCycleId`**.
   - Map Mongo `testReports` → response `product_performance.testReports[]` (see details spec doc).
3. Register controller routes:
   - `GET /renew/admin/details/:urnNo` → admin guard
   - `GET /renew/details/:urnNo` → vendor guard
4. Align **`GET /renew/admin/quick-view/:urnNo`** `urnStatus`, `payments`, `products`, `manufacturer` with `renewContext` in details (same cycle).
5. **Deploy** to the host in `BACKEND_PROXY_TARGET` / `NEXT_PUBLIC_API_URL`.
6. **CORS:** If admin ever calls API origin directly, allow admin UI origin; preferred pattern is Next proxy (no CORS).

---

## 5. Local dev checklist (ops — not code)

Admin `.env.local` (example):

```env
BACKEND_PROXY_TARGET=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:3000
```

- Nest API must be **running on port 3000** (admin Next on **3004** is fine).
- Restart admin dev server after changing `next.config.ts` / env.
- Verify: `GET http://localhost:3004/admin/renew/admin/details/URN-20260528142848` → **401** (not connection refused, not 404).

---

## 6. Acceptance tests

- [ ] `GET /renew/admin/details/URN-20260528142848?renewalCycleId=6a1edd713ec5008b997aca94` with valid admin JWT → **200**, `data[0].product_performance.testReports` populated when Mongo has saves.
- [ ] Same request on deployed staging/production → **200** (not **404**).
- [ ] Without JWT → **401** (proves route exists).
- [ ] Admin Renew Process page: yellow network banner **gone**; Product Performance / Manufacturing / Waste / Innovation show vendor data.
- [ ] `GET /renew/admin/quick-view/:urnNo` and details return consistent `urnStatus` and `renewalCycleId`.

---

## 7. Related docs

| Topic | File |
|-------|------|
| Full details + performance field map | [`BACKEND-RENEW-URN-DETAILS-AND-PERFORMANCE.md`](./BACKEND-RENEW-URN-DETAILS-AND-PERFORMANCE.md) |
| Admin tab review + comments | [`BACKEND-RENEW-ADMIN-PROCESS-REVIEW.md`](./BACKEND-RENEW-ADMIN-PROCESS-REVIEW.md) |
| Renew urnStatus / PATCH | [`../vendor/docs/BACKEND-RENEW-URN-STATUS-FLOW.md`](../vendor/docs/BACKEND-RENEW-URN-STATUS-FLOW.md) |

---

## 8. Frontend (already updated)

- Renew API calls use same-origin **`/admin/renew/...`** (Next rewrite), not hard-coded `http://localhost:3000/renew/...`.
- Rewrite: `/admin/renew/:path*` → `{BACKEND_PROXY_TARGET}/renew/:path*`.

After backend deploys **`GET /renew/admin/details/:urnNo`**, the admin renew process works without the network banner.
