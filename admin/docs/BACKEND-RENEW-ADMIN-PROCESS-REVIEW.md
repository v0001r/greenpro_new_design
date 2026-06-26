# Backend prompt: Admin renewal process review (tab review, comments, status, documents)

**Give this document to the API/backend team.**

**Context:** The admin **Renew Process** UI now mirrors the **uncertified certification** admin flow: read-only vendor data, **document verify** (version history), **admin comments + Submit**, **per-section Approve/Reject**, and Quick View **Resend to vendor** / **Submit for final review**. The frontend is implemented; these APIs must support **renewal** (`urnStatus` **12–17**, scoped by `renewalCycleId`).

**Related docs (do not duplicate blindly — implement together):**

| Topic | Doc |
|-------|-----|
| Renew `urnStatus` enum + `PATCH /renew/urn-status` | [`vendor/docs/BACKEND-RENEW-URN-STATUS-FLOW.md`](../../vendor/docs/BACKEND-RENEW-URN-STATUS-FLOW.md) |
| Joined renew details + documents on URN click | [`admin/docs/BACKEND-RENEW-URN-DETAILS-AND-PERFORMANCE.md`](./BACKEND-RENEW-URN-DETAILS-AND-PERFORMANCE.md) |
| Renew list manufacturer name | [`admin/docs/BACKEND-RENEW-ADMIN-LIST-MANUFACTURER.md`](./BACKEND-RENEW-ADMIN-LIST-MANUFACTURER.md) |
| Exclude rejected products | [`vendor/docs/BACKEND-RENEW-EXCLUDE-REJECTED-PRODUCTS.md`](../../vendor/docs/BACKEND-RENEW-EXCLUDE-REJECTED-PRODUCTS.md) |
| Product discontinue (2↔4) | [`admin/docs/renew-product-discontinue-backend-prompt.md`](./renew-product-discontinue-backend-prompt.md) |

**Test URN:** `URN-20260528142848`  
**Test cycle:** `6a1edd713ec5008b997aca94`

---

## 1. Problem if backend is unchanged

| Symptom | Likely cause |
|---------|----------------|
| Section review bar always **Pending**; Approve/Reject disabled | `GET urn-tab-review` returns `canReview: false` or no rows for renew URNs |
| Quick View **Resend** / **Submit for final review** always disabled | `summary.allReviewed` never true for renew tab keys |
| Resend / final submit fails with validation error | Admin still uses cert `PATCH /api/admin/products/urn-status` with `updateStatusTo` **0–11** instead of renew **15→16→17** |
| Admin tabs show empty forms / no documents | `GET /renew/admin/details` missing `process_renew_*` joins (see details doc) |
| Document **History** column empty | Document stream API not scoped to `renewalCycleId` / renew `productDocumentId` |

---

## 2. Renewal `urnStatus` (required)

Use the same table as vendor doc — **not** certification `0–11`:

| Code | Label | Admin UI behaviour |
|------|--------|-------------------|
| `12` | Renewal payment pending | Admin may create renewal fee |
| `13` | Renewal payment submitted | Admin approves/rejects payment |
| `14` | Renewal payment approved | Vendor edits process tabs |
| `15` | **Check process forms** | **Admin section review enabled** |
| `16` | Vendor response pending | Vendor re-edits; admin review typically off until re-submit → `15` |
| `17` | *(request code only)* Submit for final review | One call: request `17` → persist **`11`** + renewal complete ([`BACKEND-RENEW-COMPLETE-ON-FINAL-REVIEW.md`](./BACKEND-RENEW-COMPLETE-ON-FINAL-REVIEW.md)) |
| `11` | Verification completed | Read-only after successful final submit |

---

## 3. Admin URN status transitions (Quick View)

### Required: `PATCH /renew/urn-status` (admin JWT)

Same route as vendor ([`BACKEND-RENEW-URN-STATUS-FLOW.md`](../../vendor/docs/BACKEND-RENEW-URN-STATUS-FLOW.md)), admin role allowed.

**Body (admin Quick View today):**

```json
{
  "urnNo": "URN-20260528142848",
  "renewalCycleId": "6a1edd713ec5008b997aca94",
  "updateStatusType": "urn_status",
  "updateStatusTo": 16
}
```

| From | To | Admin action |
|------|-----|----------------|
| `15` | `16` | **Resend to vendor** |
| `15` | **`17`** (request) | **Submit for final review** — same transaction persists **`11`**, `product_renew_status = 2`, dates (see [`BACKEND-RENEW-COMPLETE-ON-FINAL-REVIEW.md`](./BACKEND-RENEW-COMPLETE-ON-FINAL-REVIEW.md)) |

**Rules:**

1. `updateStatusTo` must accept **`11, 12, 13, 14, 15, 16, 17`** on this route only.
2. Reject `15 → 17` when any required section review is not **approved** (return **400** with clear message).
3. Reject `15 → 16` unless at least one section is **rejected** OR product policy allows resend when all reviewed (frontend enables resend when `allReviewed && (hasRejection || allApproved)` — match cert behaviour).
4. Write **activity log** entries (same collection as cert) for resend / final submit.
5. **Do not** require cert status `4` / `5` / `6` for renew URNs on `PATCH /api/admin/products/urn-status`.

**Optional migration:** Accept renew codes on `PATCH /api/admin/products/urn-status` when `renewContext` exists — otherwise admin frontend must be pointed at `/renew/urn-status` only.

---

## 4. Section tab review (approve / reject per process tab)

Admin renew process reuses the **certification** tab-review contract:

| Method | Path (default) |
|--------|----------------|
| `GET` | `/api/admin/products/urn-tab-review/{urnNo}` |
| `PATCH` | `/api/admin/products/urn-tab-review` |

### 4.1 Required tabs for renewal (no raw materials / product design)

For URNs in **renewal** workflow (`urnStatus` in `12–17` or `renewContext` present), `requiredTabs` must list **only**:

| `tabKey` | Label (example) | Maps to renew admin tab |
|----------|-----------------|-------------------------|
| `product-performance` | Product Performance | PRODUCT PERFORMANCE |
| `manufacturing-process` | Manufacturing Process | MANUFACTURING PROCESS |
| `waste-management` | Waste Management | WASTE MANAGEMENT |
| `innovation` | Innovation | INNOVATION |

**Omit** for renew: `product-design`, `raw-materials`, `life-cycle-approach`, `product-stewardship` (unless stewardship renew tab is enabled later).

### 4.2 `canReview`

```json
{
  "canReview": true,
  "urnStatus": 15
}
```

- Set `canReview: true` when `urnStatus === 15` (Check process forms) and URN is under active `renewalCycleId`.
- Set `canReview: false` for `14`, `16`, `17`, `11` (vendor edit or completed).

### 4.3 `reviews[]` row shape (unchanged from cert)

```json
{
  "tabKey": "product-performance",
  "stepId": null,
  "reviewStatus": 0,
  "rejectionRemarks": null,
  "reviewedBy": null,
  "reviewedAt": null
}
```

`reviewStatus`: `0` = pending, `1` = approved, `2` = rejected.

**Storage:** Persist per `(urnNo, renewalCycleId, tabKey)` in renew-specific table or extend existing `urn_tab_review` with `renewalCycleId` — cert rows without cycle id must not collide with renew rows.

### 4.4 `PATCH` body (approve / reject)

```json
{
  "urnNo": "URN-20260528142848",
  "renewalCycleId": "6a1edd713ec5008b997aca94",
  "tabKey": "manufacturing-process",
  "decision": "rejected",
  "rejectionRemarks": "Supporting documents incomplete."
}
```

- On **reject**, require non-empty `rejectionRemarks` (frontend sends plain text from submitted admin comment).
- Return updated `review` + `summary` in PATCH response (same as cert).

### 4.5 `summary` (gates Quick View buttons)

```json
{
  "summary": {
    "totalRequired": 4,
    "pending": 0,
    "approved": 3,
    "rejected": 1,
    "allReviewed": true,
    "allApproved": false,
    "hasRejection": true
  }
}
```

Frontend Quick View logic (same as uncertified):

| Condition | Enable |
|-----------|--------|
| `!allReviewed` | Neither Resend nor Submit final |
| `allReviewed && (hasRejection \|\| allApproved)` | **Resend to vendor** → `16` |
| `allReviewed && allApproved` | **Submit for final review** → `17` |

---

## 5. Process comments (admin Submit on each tab)

| Method | Path (admin — required) |
|--------|-------------------------|
| `GET` | `/renew/admin/process-comments/{urnNo}?renewalCycleId=` |
| `POST` | `/renew/admin/process-comments` |

Do **not** route admin through `/process-comments` (cert URN status) or `/renew/process-comments` (vendor URN ownership — error: *Authenticated user does not own this URN*).

### 5.1 POST body (per tab — same field names as cert)

```json
{
  "urnNo": "URN-20260528142848",
  "renewalCycleId": "6a1edd713ec5008b997aca94",
  "productPerformance": "<packed html payload>"
}
```

| `tabKey` | POST field (frontend) |
|----------|------------------------|
| `product-performance` | `productPerformance` |
| `manufacturing-process` | `manfacturingProcess` (keep legacy typo for compatibility) |
| `waste-management` | `wasteManagement` |
| `innovation` | `productInnovation` |

- Store comments scoped by **`urnNo` + `renewalCycleId`**.
- `GET` must return the same fields for the active renewal cycle so admin tabs hydrate after refresh.

---

## 6. Admin read-only details + documents (verify)

Admin does **not** upload on process tabs. Backend must return saved vendor data on:

`GET /renew/admin/details/:urnNo?renewalCycleId=`

See [`BACKEND-RENEW-URN-DETAILS-AND-PERFORMANCE.md`](./BACKEND-RENEW-URN-DETAILS-AND-PERFORMANCE.md) for full join list. Minimum for **admin review UI**:

| Tab | Required on `data[0]` (or root) |
|-----|----------------------------------|
| Product Performance | `product_performance.testReports[]`, docs with `documentForm` containing `product_performance`, subsection `test_report_files` |
| Manufacturing | `process_manufacturing` (e.g. `beyondTheFenceInitiatives`), `process_manufacturing_documents[]`, optional `manufacturingUnits` / units summary on quick-view |
| Waste | `process_waste_management` (e.g. `wmImplementationDetails`), `process_waste_management_documents[]` |
| Innovation | `process_innovation`, `process_innovation_documents[]` |
| All tabs | `all_renew_product_documents[]` **or** per-section doc arrays with `documentLink`, `documentOriginalName`, `documentName`, `productDocumentId`, `documentForm`, `documentFormSubsection`, `versionNo` |

### Document version history (verify)

Admin **History** column uses the same document-stream endpoint as certification, with query params including:

- `urnNo`
- `productDocumentId`
- `documentForm` / `documentFormSubsection`
- **`renewalCycleId`** (required for renew — do not return cert-cycle versions)

If stream is missing cycle filter, admins will see wrong or empty version lists.

---

## 7. Payment tab (separate from section review)

Renew **payment** is not in `urn-tab-review` required tabs.

| Action | Endpoint (existing pattern) |
|--------|----------------------------|
| Create renewal fee | `POST /payments` with `paymentType: "renew"` |
| Approve / reject | `PATCH /payments/{urnNo}` + update `urnStatus` to `14` on approve |

Align payment approve with `urnStatus: 14` via **`PATCH /renew/urn-status`** when possible (see status flow doc).

---

## 8. Implementation checklist (backend)

### Status

- [ ] `PATCH /renew/urn-status` accepts admin JWT and transitions `15→16`, `15→17`, `17→11`.
- [ ] Validator on cert `PATCH /api/admin/products/urn-status` does **not** break renew (or renew never uses that route).

### Tab review

- [ ] `GET urn-tab-review/{urn}` detects renew URN and returns 4 required tabs + `canReview` when `urnStatus === 15`.
- [ ] Reviews persisted per `renewalCycleId`.
- [ ] `PATCH urn-tab-review` approve/reject works for all four `tabKey` values.
- [ ] `summary` drives resend vs submit-final gating.

### Comments

- [ ] `GET/POST /process-comments` scoped to `renewalCycleId` for renew URNs.
- [ ] Field names match cert (`manfacturingProcess` typo preserved).

### Details + documents

- [ ] `GET /renew/admin/details` returns process fields + document metadata for all four sections (details doc).
- [ ] Document stream API filters by `renewalCycleId`.

### Activity log

- [ ] Resend / final submit / section reject write activity rows readable by `GET /activity-log/{urn}`.

---

## 9. Acceptance tests (manual)

Use `URN-20260528142848`, cycle `6a1edd713ec5008b997aca94`.

1. Vendor submits for review → `urnStatus: 15`.
2. `GET urn-tab-review/{urn}` → `canReview: true`, `totalRequired: 4`, four pending reviews.
3. Admin approves all four tabs → `summary.allApproved: true` → Quick View enables **Submit for final review** → `urnStatus: 17`.
4. Alternate path: reject one tab + comment → **Resend to vendor** → `urnStatus: 16`; vendor fixes and returns to `15`.
5. Admin tabs show vendor text and documents with working **History** on renew uploads.
6. `POST /process-comments` for `productPerformance` returns on subsequent `GET` for same cycle.

---

## 10. Frontend contract (already deployed)

| Feature | Admin files |
|---------|-------------|
| Section review + comments shell | `RenewAdminProcessReviewProvider`, `RenewAdminProcessTabShell` |
| Tab keys / comment fields | `admin/lib/renew/renewAdminTabKeys.ts` |
| Read-only documents | `admin/lib/renew/renewDocumentRows.ts` |
| Quick View resend / final | `RenewQuickViewTab.tsx` (status patch — target **`PATCH /renew/urn-status`**) |
| Review enabled when | `urnStatus === 15` (`RENEW_URN_STATUS.CHECK_PROCESS_FORMS`) |

After backend implements §3–§6, admin renewal review matches initial certification behaviour end-to-end.
