# Backend prompt: Renew process document delete (Manufacturing, Waste, Innovation)

## Problem

Vendor renew UI deletes supporting documents on **Manufacturing**, **Waste Management**, and **Innovation** tabs. The frontend sends the correct renew scope, but documents remain in the database.

### Observed vendor request (fails today)

```
DELETE /documents/{productDocumentId}
  ?urnNo=URN-20260605113319
  &sectionKey=process_manufacturing
  &processType=renewal
  &renewalCycleId=6a26719a22375978fb33e020
```

Response: **4xx** (request rejected). Document still returned on `GET /renew/details` and `GET /renew/process-manufacturing/:urnNo`.

Product Performance renew delete is partially covered via `POST /renew/process-product-performance` + `existingDocumentIds`. **Manufacturing / waste / innovation renew POST endpoints do not yet apply document keep-list semantics.**

---

## Required behavior

Scope key for all renew document mutations: **`urnNo` + `renewalCycleId` + `processType=renewal`**.

### Option A — `DELETE /documents/{id}` (preferred, matches uncertified UX)

Extend existing delete handler to accept renew query params:

| Param | Required for renew | Notes |
|-------|-------------------|-------|
| `urnNo` | Yes | |
| `sectionKey` | Yes | e.g. `process_manufacturing`, `process_waste_management`, `process_innovation` |
| `processType` | Yes | Must be `renewal` |
| `renewalCycleId` | Yes | Active cycle ObjectId/string |

Validation:

1. Document exists and belongs to vendor + URN.
2. Document row’s `renewalCycleId` matches query `renewalCycleId`.
3. `documentForm` matches `sectionKey` (or mapped alias).
4. Soft-delete document (`isDeleted`, `deletedAt`, `deletedBy`).
5. Exclude from `GET /renew/details`, `GET /renew/process-*`, `all_renew_product_documents` for that cycle.

Response:

```json
{ "success": true, "message": "Document deleted successfully" }
```

Do **not** return HTTP 200 with `{ "success": false }` without the client treating it as failure.

---

### Option B — Section POST keep-list (fallback used by vendor today)

On these endpoints, honor **`existingDocumentIds`** (JSON array of `productDocumentId` to **keep**). Documents for that URN+cycle+section **not** listed are soft-deleted.

| Endpoint | Section documents |
|----------|-------------------|
| `POST /renew/process-manufacturing` | `documentForm` includes `process_manufacturing` |
| `POST /renew/process-waste-management` | `documentForm` includes `process_waste` |
| `POST /renew/process-innovation` | `documentForm` includes `process_innovation` / `innovation` |

Example — delete doc `21`, keep none:

```
urnNo=URN-20260605113319
renewalCycleId=6a26719a22375978fb33e020
renewalType=1
beyondTheFenceInitiatives=...
processManufacturingStatus=1
existingDocumentIds=[]
```

After POST, `GET /renew/process-manufacturing/URN-...?renewalCycleId=...` must **not** return document `21`.

Same pattern as product performance (see `admin/docs/renew-product-performance-storage-backend-prompt.md`).

---

## Acceptance tests

- [ ] Upload 1 manufacturing supporting doc on renew cycle → `DELETE` with renew params → doc gone on GET.
- [ ] Upload 2 docs → POST with `existingDocumentIds: "[<id-of-remaining>]"` → other doc soft-deleted.
- [ ] Cycle 1 doc not deleted when deleting on cycle 2 (`renewalCycleId` mismatch → 403/404).
- [ ] Initial-cert `DELETE` without `processType=renewal` cannot delete renew-cycle rows (or returns clear error).
- [ ] Repeat for waste + innovation sections.

---

## Related docs

- [`BACKEND-RENEW-PAYMENTS-DOCUMENTS-BY-CYCLE.md`](./BACKEND-RENEW-PAYMENTS-DOCUMENTS-BY-CYCLE.md)
- [`renew-product-performance-storage-backend-prompt.md`](./renew-product-performance-storage-backend-prompt.md)
- [`renew-frontend-pattern-prompt.md`](./renew-frontend-pattern-prompt.md)
