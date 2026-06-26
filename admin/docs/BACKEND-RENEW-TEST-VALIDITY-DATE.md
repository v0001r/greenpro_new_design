# Backend prompt: Test renewal — valid till date change must start a new cycle

**Give this document to the API/backend team.**

**Problem (observed):** Admin uses **Test Renewal (Temp)** to change `validtill_date` on a URN that was **just renewed**. The renew process UI still shows **Verification Completed** and a fully green workflow. Payment and process documents still belong to the **previous** cycle.

**Expected:** Each valid-till change for testing creates a **new renewal cycle** (`cycleNo` increments). The active cycle is **fresh**: `urn_status = 12`, empty/new `process_renew_*` rows, no prior-cycle payment/docs surfaced as current.

**Test URN:** `URN-20260528142848`

---

## 1) Endpoint

### `PATCH /renew/admin/test-validity` (admin JWT only)

**Body:**

```json
{
  "urnNo": "URN-20260528142848",
  "validTillDate": "2026-03-01",
  "startNewRenewalCycle": true
}
```

| Field | Required | Notes |
|-------|----------|--------|
| `urnNo` | Yes | |
| `validTillDate` | Yes | ISO `YYYY-MM-DD` (or same format as certified edit) |
| `startNewRenewalCycle` | No | Default **`true`** for this route |

**Legacy alias (optional):** `PATCH /api/admin/products/renew-validity` — same behaviour when `startNewRenewalCycle` is true.

---

## 2) Required server behaviour (single transaction)

When `startNewRenewalCycle !== false`:

| Step | Action |
|------|--------|
| 1 | Update product/URN `validtill_date` to `validTillDate` |
| 2 | Mark previous renewal cycle **`completed`** (if not already) |
| 3 | **Insert new** `renewal_cycle` row with `cycleNo = previousMax + 1`, `status = in_progress` |
| 4 | Set `renew_context.activeRenewalCycle` / `renewalCycleId` to the **new** cycle id |
| 5 | Set **`urn_status = 12`** (renewal payment pending / fee generated) |
| 6 | Set **`product_renew_status = 0`** (or your “renewal not complete” code — **not** `2`) |
| 7 | Do **not** copy previous cycle `process_renew_*` or payment rows into the new cycle |
| 8 | Activity log (optional): “Test renewal cycle started” |

**Do not** leave `urn_status = 11` while exposing an `in_progress` cycle — the admin/vendor UI treats `11` as “Renewal Completed”.

---

## 3) Success response (200)

Return the **post-update** envelope so the test page can show snapshot without guessing:

```json
{
  "success": true,
  "urnNo": "URN-20260528142848",
  "validTillDate": "2026-03-01",
  "urnStatus": 12,
  "productRenewStatus": 0,
  "renewContext": {
    "renewalCycleId": "<newCycleObjectId>",
    "urnStatus": 12,
    "productRenewStatus": 0,
    "activeRenewalCycle": {
      "id": "<newCycleObjectId>",
      "cycleNo": 2,
      "status": "in_progress"
    }
  }
}
```

---

## 4) Read APIs must align with the new cycle

After this PATCH, these must resolve the **new** `renewalCycleId` and `urn_status = 12`:

| Route | Notes |
|-------|--------|
| `GET /renew/admin/quick-view/:urnNo` | `renewContext.renewalCycleId` = new id; `activeRenewalCycle.cycleNo` incremented |
| `GET /renew/admin/details/:urnNo` | Empty/new `process_renew_*` for new cycle unless vendor has saved |
| `GET /renew/process-product-performance/:urnNo?renewalCycleId=` | No data from cycle 1 when querying cycle 2 |

If `activeRenewalCycle` still points at the **completed** cycle while `renewContext.renewalCycleId` is new, the frontend will prefer the new id but workflow may still show completed until `urn_status` is 12.

---

## 5) Multiple test runs

| Run | `cycleNo` | Persisted `urn_status` |
|-----|-----------|-------------------------|
| First renewal completed | 1 | 11 |
| Test PATCH valid till #1 | 2 | 12 |
| Test PATCH valid till #2 | 3 | 12 |

Each PATCH with `startNewRenewalCycle: true` increments cycle and resets flow — never reuse cycle 1 as “active” for a new test.

---

## 6) Acceptance tests

- [ ] Complete renewal on cycle 1 (`urn_status` 11, `product_renew_status` 2).
- [ ] `PATCH /renew/admin/test-validity` with earlier `validTillDate` → **200**, `cycleNo = 2`, `urn_status = 12`.
- [ ] Admin renew Quick View → workflow at **Renewal Fee Generated**, not “Renewal Completed”.
- [ ] Payment tab → no approved payment for cycle 2 until new fee flow runs.
- [ ] Manufacturing tab → no cycle-1 documents unless explicitly viewing history.
- [ ] Second PATCH → `cycleNo = 3`, still `urn_status = 12`.

---

## 7) Payments & documents (required for fresh UI)

Starting a new cycle must **not** surface prior-cycle payment or process documents. Implement per:

**[`BACKEND-RENEW-PAYMENTS-DOCUMENTS-BY-CYCLE.md`](./BACKEND-RENEW-PAYMENTS-DOCUMENTS-BY-CYCLE.md)**

Summary:

- Tag every renew `payments` row with `renewalCycleId`.
- `GET /renew/admin/quick-view` and `GET /renew/admin/details` return **only** data for the active/request cycle (`payments: []` for a new cycle).
- `POST /payments` and `PATCH /payments/{urn}` require `renewalCycleId`.

## 8) Frontend (deployed)

- Test page: `admin/app/dashboard/products/test-renewal/page.tsx` → `patchRenewTestValidity()` (`admin/lib/renew/renewTestValidity.service.ts`).
- Renew shell: `pickActiveRenewalCycleId` + `resolveRenewDisplayUrnStatus` (`admin/lib/renew/renewCycleContext.ts`).
- Payment tab: `pickRenewPayment(..., renewalCycleId)` — hides legacy payments not tagged with the active cycle.

Default env override: `NEXT_PUBLIC_PATCH_RENEW_VALIDITY_PATH=/renew/admin/test-validity`
