# Backend prompt: Renewal payments & documents scoped by `renewalCycleId`

**Give this document to the API/backend team.**

**Problem (observed):** After **Test Renewal** starts a **new cycle** (`urn_status = 12`, cycle no. incremented), the renew process workflow refreshes, but:

- **Payment tab** still shows the **previous cycle’s** approved payment (amounts, reference no., status “Payment Approved”).
- **Process tabs** (Manufacturing, Waste, Innovation, Performance) may still show **prior-cycle** documents and saved form data.

**Root cause:** `payments` rows and `process_renew_*` / document rows are stored or returned **without** filtering by active `renewalCycleId`. Quick-view returns the latest renew payment for the URN regardless of cycle.

**Test URN:** `URN-20260528142848`

---

## 1) Data model — payments

Add (or enforce) on the **payments** collection/table:

| Field | Type | Required for renew |
|-------|------|-------------------|
| `urnNo` | string | Yes |
| `paymentType` | string | `"renew"` |
| `renewalCycleId` | ObjectId / string | **Yes** for renew rows |
| `paymentStatus` | number | 0–3 |
| `quoteAmount`, `quoteGstAmount`, `quoteTdsAmount`, `quoteTotal` | number | |
| `paymentMode`, `paymentReferenceNo` | string | Vendor submit |
| `proposal_file`, etc. | file refs | Scoped to cycle |

**Unique constraint (recommended):** one active renew payment row per `(urnNo, renewalCycleId, paymentType)` — or allow history with “current” flag per cycle.

### On `PATCH /renew/admin/test-validity` with `startNewRenewalCycle: true`

- Do **not** mutate or delete cycle-1 payment rows (history).
- Do **not** return cycle-1 payment as the active payment for cycle 2.
- Cycle 2 has **no** payment row until admin `POST /payments` creates one.

---

## 2) Read APIs — return cycle-scoped payment only

### `GET /renew/admin/quick-view/:urnNo`

**Query:** `renewalCycleId` (optional; default = `renew_context.renewalCycleId`)

**Payments in response:**

```json
{
  "renewContext": { "renewalCycleId": "<cycle2Id>", "activeRenewalCycle": { "cycleNo": 2, "status": "in_progress" } },
  "urnStatus": 12,
  "payments": [],
  "payment": null
}
```

- If no payment exists for **that** `renewalCycleId`, return **`payments: []`** and **`payment: null`** (not cycle-1 row).
- If a payment exists for the cycle, return **only that row** in `payments[]` / `payment`.

### `GET /renew/admin/details/:urnNo?renewalCycleId=`

- Each `data[i].payments` array must contain **only** payments for the requested cycle (typically 0 or 1 renew row).
- Do not merge all historical renew payments into details.

### `GET /renew/vendor/quick-view/:urnNo` (vendor)

Same rules as admin quick-view.

---

## 3) Write APIs — always bind payment to cycle

### `POST /payments` (admin creates renewal fee)

**Body (multipart):** must accept:

| Field | Required |
|-------|----------|
| `urnNo` | Yes |
| `paymentType` | `"renew"` |
| `renewalCycleId` | **Yes** — active in-progress cycle |
| `quoteAmount`, `quoteGstAmount`, `quoteTdsAmount`, `quoteTotal` | Yes |
| `proposal_file` | Yes |

- Reject or **400** if `renewalCycleId` missing on renew payments.
- Reject if cycle is `completed` or `urn_status` is 11 without a new in-progress cycle.

### `PATCH /payments/{urnNo}` (approve / reject)

**Body:**

```json
{
  "paymentType": "renew",
  "renewalCycleId": "<activeCycleId>",
  "paymentStatus": 2
}
```

- Update **only** the payment row matching `(urnNo, paymentType: renew, renewalCycleId)`.
- On approve (`paymentStatus: 2`), set `urn_status` → **14** for that cycle (existing renew flow).

**If approve returns** `ProcessRenewProductPerformance validation failed: renewalCycleId is required`:

- The payment handler is creating/updating `process_renew_product_performance` **without** copying `renewalCycleId` from the payment PATCH body/query.
- Fix: on renew payment approve, either skip performance upsert until vendor saves that tab, or `findOneAndUpdate({ urnNo, renewalCycleId }, …, { upsert: true })` using the same cycle id as the payment row.
- Admin frontend: sends `renewalCycleId` + `renewal_cycle_id` on `PATCH /payments/{urnNo}` (body and query). **Do not** call vendor `POST /renew/process-product-performance` from admin approve (returns *Authenticated user does not own this URN*).

**If approve returns** `E11000 duplicate key … process_renew_manufacturing … uniq_process_renew_manufacturing_urn`:

- Payment approve (cycle 2+) is inserting/upserting `process_renew_manufacturing` with filter/key **only** `{ urnNo }`, but cycle 1 already has a row.
- Fix:
  1. Change unique index from `{ urnNo: 1 }` to `{ urnNo: 1, renewalCycleId: 1 }` on `process_renew_manufacturing` (and the same pattern for `process_renew_waste_management`, `process_renew_innovation` if they share urn-only indexes).
  2. On `PATCH /payments/{urnNo}` approve and/or `PATCH /renew/urn-status` → 14, use `findOneAndUpdate({ urnNo, renewalCycleId }, stub, { upsert: true })` — copy `renewalCycleId` from the payment PATCH body/query.
  3. Do **not** attempt to re-insert cycle-1 manufacturing rows when starting cycle 2.

---

## 4) Documents & process data — same scope key

**Scope key for all renew reads/writes:** `urnNo` + **`renewalCycleId`**

| Resource | Filter |
|----------|--------|
| `process_renew_product_performance` | `urnNo` + `renewalCycleId` |
| `process_renew_manufacturing` | same |
| `process_renew_waste_management` | same |
| `process_renew_innovation` | same |
| `process_*_documents` / `all_renew_product_documents` | `renewalCycleId` on each row |
| Document stream / version history | Query param `renewalCycleId` required for renew |
| `urn_tab_review` / process comments | `(urnNo, renewalCycleId, section)` |

### New test cycle

When cycle 2 starts:

- `GET /renew/admin/details/...?renewalCycleId=<cycle2>` → empty `process_renew_*` sections and **no** documents from cycle 1.
- Document stream for cycle 2 returns empty until new uploads.
- **History** may list prior-cycle versions if productDocumentId spans cycles — main table shows **current cycle only**.

---

## 5) Frontend (deployed) — defensive filtering

Until backend filters responses:

- `pickRenewPayment(..., renewalCycleId)` ignores renew payments **without** matching `renewalCycleId` → Payment tab shows **create fee** form for new cycle.
- Quick-view/details requests pass `?renewalCycleId=` when active cycle is known.
- `POST /payments` and `PATCH /payments/{urn}` send `renewalCycleId`.

**Full fix still requires backend** to tag payments and filter GET responses; otherwise Quick View renewal fee card may still show old totals from unscoped API data.

---

## 6) Acceptance tests

- [ ] Complete renewal on cycle 1 (payment approved, docs saved).
- [ ] `PATCH /renew/admin/test-validity` → cycle 2, `urn_status = 12`.
- [ ] `GET /renew/admin/quick-view/URN-...?renewalCycleId=<cycle2>` → `payments: []`, renewal fee not 4,500 / not “Payment Approved”.
- [ ] Admin Payment tab → empty / “Create renewal fee” (frontend).
- [ ] `POST /payments` with `renewalCycleId=<cycle2>` → new row; GET returns only that row for cycle 2.
- [ ] `GET /renew/admin/details/...?renewalCycleId=<cycle2>` → no cycle-1 manufacturing/waste/performance docs in primary arrays.
- [ ] Cycle 1 payment still queryable by `renewalCycleId=<cycle1>` for audit/history.

---

## 7) Related docs

- Test cycle start: [`BACKEND-RENEW-TEST-VALIDITY-DATE.md`](./BACKEND-RENEW-TEST-VALIDITY-DATE.md)
- Details join: [`BACKEND-RENEW-URN-DETAILS-AND-PERFORMANCE.md`](./BACKEND-RENEW-URN-DETAILS-AND-PERFORMANCE.md)
- Completion: [`BACKEND-RENEW-COMPLETE-ON-FINAL-REVIEW.md`](./BACKEND-RENEW-COMPLETE-ON-FINAL-REVIEW.md)
