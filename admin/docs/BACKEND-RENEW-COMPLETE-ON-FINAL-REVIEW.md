# Backend prompt: Complete renewal on admin “Submit for final review” (status 17)

**Give this document to the API/backend team.**

**Problem (observed):** Admin clicks **Submit for final review**. DB shows `urn_status = 17`, but:

- `product_renew_status` is **not** `2` (renewal complete)
- `urn_status` stays **17** instead of moving to **11** (verification completed)
- `renewed_date`, `validtill_date`, notify dates are **unchanged**
- Certified products are **not** treated as renewed for the active cycle
- Renew section documents are not promoted as the **current** version for display

**Root cause (likely):**

1. Admin UI was calling **`PATCH /api/admin/products/urn-status`** (certification DTO, `updateStatusTo` 0–11 only). That may persist `17` on a generic column **without** running `change_urn_status()` renewal completion logic.
2. Request missing **`renewalCycleId`** — completion runs against wrong or no cycle.
3. `change_urn_status()` completion block runs on **`updateStatusTo === 17`** but only when invoked from the **renew** handler, not the cert admin route.

**Frontend fix (deployed):** Admin renew status patches use **`PATCH /renew/urn-status`** with `renewalCycleId` (`admin/services/renew/renewUrnStatus.service.ts`).

---

## 1) Intended business rule (confirmed)

**Single atomic step:** Admin **Submit for final review** sends **`updateStatusTo: 17`**. The server must **not** persist `urn_status = 17` as a resting state. In the **same transaction**, when handling `17`, apply **all** renewal-completion updates together.

```json
PATCH /renew/urn-status
{
  "urnNo": "URN-20260528142848",
  "renewalCycleId": "6a1edd713ec5008b997aca94",
  "updateStatusType": "urn_status",
  "updateStatusTo": 17
}
```

### What happens simultaneously inside `change_urn_status()` (or equivalent)

| Step | Field / action | Persisted value |
|------|----------------|-----------------|
| 1 | `renewed_date` | `now` |
| 2 | `product_renew_status` | **`2`** (renewal complete for this cycle) |
| 3 | `urn_status` | **`11`** (verification completed) |
| 4 | `validtill_date` | extend **+24 months** (year-end rule — same as initial renewal) |
| 5 | Notify dates | recalculate (existing notify job rules) |
| 6 | Documents | promote renew uploads for this `renewalCycleId` as **current** (see §5) |
| 7 | Activity log | e.g. “Renewal completed” / “Final review approved” |

**API contract:**

- **`17`** = admin action code in the request body only (meaning: “approve final review and complete renewal”).
- **`11` + `product_renew_status = 2`** = what clients read after a successful response.
- **Never** leave the URN at `17` in the database after this call succeeds.

There is **no** separate admin step `17 → 11`; that transition is internal to the handler for `updateStatusTo === 17`.

---

## 2) Required endpoint

### `PATCH /renew/urn-status` (admin JWT)

Same route as vendor renew status ([`vendor/docs/BACKEND-RENEW-URN-STATUS-FLOW.md`](../../vendor/docs/BACKEND-RENEW-URN-STATUS-FLOW.md)).

| Field | Required | Notes |
|-------|----------|--------|
| `urnNo` | Yes | |
| `renewalCycleId` | **Yes** for completion | Must match active `renew_context.renewalCycleId` |
| `updateStatusType` | Yes | `"urn_status"` |
| `updateStatusTo` | Yes | `11, 12, 13, 14, 15, 16, 17` |

**Do not** rely on `PATCH /api/admin/products/urn-status` for renew transitions.

### Success response (200)

Return **post-completion** state so UI refetch is consistent:

```json
{
  "success": true,
  "urnNo": "URN-20260528142848",
  "renewalCycleId": "6a1edd713ec5008b997aca94",
  "urnStatus": 11,
  "productRenewStatus": 2,
  "renewedDate": "2026-06-02T12:00:00.000Z",
  "validtillDate": "2028-12-31T00:00:00.000Z",
  "message": "Renewal completed"
}
```

---

## 3) `renewalCycleId` — multi-renew support

Store and validate per cycle:

| Concept | Suggestion |
|---------|------------|
| `renew_context` on URN / product | `{ renewalCycleId, renewalCycleNo, productRenewStatus, startedAt, completedAt }` |
| Process data (MP/WM/Innovation/Performance docs) | All renew saves include `renewalCycleId` |
| Tab reviews | `urn_tab_review` rows keyed by `(urnNo, renewalCycleId, tabKey)` |
| Completion on 17 | Only mutates products/URN fields for **that** `renewalCycleId`; prior cycles remain historical |

**Next renewal** (future): new `renewalCycleId`, reset `product_renew_status` to in-progress (`0`/`1`), `urn_status` → `12`, new fee row. Do not overwrite previous cycle documents.

---

## 4) Certified products under URN

On completion (`17` handler):

1. For each **certified** EOI under URN (`product_status === 2`), set renewal-complete flags for the cycle (exact column names per your schema), e.g.:
   - `product_renew_status = 2` at URN or per-product level
   - `renewed_date` on product / registration row
2. **Rejected** (`3`) and **discontinued** (`4`) products: unchanged.
3. List/detail APIs must continue to **exclude rejected** from renew vendor UI ([`vendor/docs/BACKEND-RENEW-EXCLUDE-REJECTED-PRODUCTS.md`](../../vendor/docs/BACKEND-RENEW-EXCLUDE-REJECTED-PRODUCTS.md)).

---

## 5) Documents — current version after renew

After renewal completes for `renewalCycleId`:

1. **Promote** renew uploads for that cycle to “current” for each `(eoiNo, documentForm, documentFormSubsection)` (or your version table’s `is_current` flag).
2. Supersede prior cert-cycle versions only where business rules say renew replaces cert for that subsection.
3. APIs used by admin/vendor read paths must return **current** rows by default:
   - `GET /renew/admin/details/{urn}?renewalCycleId=`
   - `GET /renew/details/{urn}?renewalCycleId=`
   - Document stream / version history: filter `renewalCycleId`; `History` shows all versions, main table shows **latest verified/current** for that cycle.
4. Fields: `productDocumentId`, `renewalCycleId`, `documentForm`, `documentLink`, `updatedDate` on `process_*_documents` / `all_renew_product_documents`.

---

## 6) Allowed transitions (admin)

| From | Request `updateStatusTo` | Persisted `urn_status` | Action |
|------|--------------------------|------------------------|--------|
| `15` | `16` | `16` | Resend to vendor |
| `15` | **`17`** | **`11`** (same request — §1 side effects) | Submit for final review = **complete renewal** |

Reject `15 → 17` unless all required tab reviews are **approved** (same as frontend gating).

**Legacy data:** If any URN is stuck at `17` from an old cert-route bug, a one-off migration or idempotent `PATCH` with `updateStatusTo: 17` should re-run completion and land on `11`.

---

## 7) Implementation checklist

- [ ] `PATCH /renew/urn-status` registered; admin role allowed.
- [ ] `updateStatusTo: 17` invokes **same** completion logic as legacy `change_urn_status(17)` (dates, `product_renew_status`, `urn_status → 11`).
- [ ] `renewalCycleId` required on completion; **400** if missing or mismatch.
- [ ] Cert endpoint `PATCH /api/admin/products/urn-status` **rejects** 12–17 or delegates to renew service when `renewContext` present.
- [ ] `GET` quick view / details return updated `urnStatus: 11`, `productRenewStatus: 2`, dates.
- [ ] Document current-version promotion for completed cycle.
- [ ] Activity log entry written.

---

## 8) Acceptance tests

Use `URN-20260528142848`, cycle `6a1edd713ec5008b997aca94`.

1. URN at `urn_status: 15`, all four process tabs approved.
2. `PATCH /renew/urn-status` with `updateStatusTo: 17` + `renewalCycleId` → **200**.
3. DB: `urn_status = 11`, `product_renew_status = 2`, `renewed_date` set, `validtill_date` extended ~24 months (year-end rule).
4. `GET /renew/admin/details` shows completed context; process documents for that cycle visible.
5. Document stream “current” row matches latest renew upload per subsection.
6. Wrong `renewalCycleId` → **400**; no partial updates.
7. `PATCH /api/admin/products/urn-status` with `updateStatusTo: 17` → **400** or explicit deprecation message.

---

## 9) Frontend contract (after this deploy)

| Action | Service |
|--------|---------|
| Resend to vendor | `resendRenewToVendor()` → `16` |
| Submit for final review | `submitRenewForFinalReview()` → `17` (backend completes → `11`) |
| Payment approve | `approveRenewPaymentUrnStatus()` → `14` |

Files: `admin/services/renew/renewUrnStatus.service.ts`, `admin/components/renew-process/RenewQuickViewTab.tsx`, `admin/components/renew-process/RenewPaymentTab.tsx`.

---

## 10) Workflow labels (UI)

Admin/vendor workflow step **“Final verification pending”** (code `17`) describes the **action** the admin takes. After success, badges and `GET` details should show **“Verification completed”** (`urn_status: 11`) because completion is simultaneous with that action.
