# Backend prompt: Allow repeated saves until vendor “Submit for review”

Copy into your API/back-end task. The vendor portal **removed** client-side “already submitted” blocking for Product Design, Product Performance, and Product Stewardship.

---

## Vendor workflow

1. Vendor fills process tabs (Product Design, Performance, Raw Materials, etc.) and clicks **Save & Next** on each section **as many times as needed**.
2. When ready, vendor uses **Quick View → Submit for review**, which sets **`urn_status = 4`**.
3. After status **4**, only Quick View and Payment tabs are available; process forms are locked.

Helpers: `vendor/lib/urnVendorSubmitForReview.ts` — `canVendorResaveProcessSections`, `isVendorUrnLockedAfterReviewSubmit`.

---

## Remove on the API

| Remove | Notes |
|--------|--------|
| **409 / 400** “already submitted” / “edit before resubmitting” when payload unchanged | Allow idempotent **200** on repeat `POST` with same body |
| “Duplicate submission” guards on `POST /product-design`, `POST /product-performance`, raw-materials POSTs | Unless `urn_status === 4` (locked) |
| Rejecting second save because `productDesignStatus` or section status is already saved | Status flags are informational; do not block updates before review |

---

## Keep

| Keep | Notes |
|------|--------|
| Auth + `urnNo` ownership | |
| Validation rules agreed in section-specific prompts (at least one field, file types, etc.) | |
| **Block updates when `urn_status === 4`** (optional server mirror of vendor lock) | Message: `This URN is submitted for review and cannot be edited.` |
| Document retention / replace semantics | |

---

## Acceptance tests

- [ ] `POST /product-design` twice with identical multipart + JSON → **200** both times while `urn_status` is 3 (or 1/2 with payment approved).
- [ ] Second `POST` after first save with **new** supporting file → **200**, files appended/replaced per your design.
- [ ] `POST /product-design` while `urn_status === 4` → **403** or **400** with lock message (if enforced server-side).
- [ ] After vendor submit for review (`urn_status` 4), GET URN details still returns saved product design documents.

---

## Reference (vendor)

- Removed duplicate-save refs: `vendor/app/urn-details/[urn]/page.tsx` (Product Design / Performance / Stewardship handlers)
- Submit for review: `handleSubmitForReview` → `updateStatusTo: 4`
