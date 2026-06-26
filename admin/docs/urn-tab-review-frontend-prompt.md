# Admin portal — URN tab-wise review UI

## When to show review UI

- Show **Approve / Reject** controls only when **`urnStatus === 4`** (Admin Review Pending), via API `canReview: true`.
- No tab-review actions on Quick View, Payment, Site Visits.
- Do **not** use vendor completion flags (`productDesignStatus`, `processManufacturingStatus`, etc.).

## API (Admin Products)

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/api/admin/products/urn-tab-review/{urnNo}` | Load decisions + summary |
| `PATCH` | `/api/admin/products/urn-tab-review` | Approve/reject one tab/step |

Env overrides: `NEXT_PUBLIC_URN_TAB_REVIEW_GET_PATH`, `NEXT_PUBLIC_URN_TAB_REVIEW_PATCH_PATH`.

## Reject flow

- No separate “rejection remarks” modal.
- **Reject** requires an **admin comment** for that section (process tabs: submit comment in `AdminRichReviewSection` first; raw materials: text in step comment area — auto-saved on reject if not saved yet).
- Optional plain-text copy of the comment may be sent as `rejectionRemarks` on PATCH for activity log / vendor display.

## Review status

| `reviewStatus` | Meaning |
|----------------|---------|
| `0` | Pending |
| `1` | Approved |
| `2` | Rejected |

## Scope

**7 process tabs:** `product-design`, `product-performance`, `manufacturing-process`, `waste-management`, `life-cycle-approach`, `product-stewardship`, `innovation`.

**Raw materials:** `tabKey: "raw-materials"`, `stepId: 1..15` (only `visibleRawMaterialSteps` required).

## Quick View gating (`urnStatus === 4`)

| Condition | Resend to Vendor | Submit for Final Review |
|-----------|------------------|-------------------------|
| Not all reviewed | Disabled | Disabled |
| All reviewed, any rejected | Enabled | Disabled |
| All reviewed, all approved | Disabled | Enabled |

Implementation: `deriveQuickViewActions()` in `admin/lib/urnTabReview.ts`, wired in `UrnProcessDetail.tsx`.

## Frontend files

| File | Role |
|------|------|
| `admin/lib/urnTabReview.ts` | API client, parsers, gating helpers |
| `admin/components/products/uncertified/AdminTabReviewActions.tsx` | Approve/Reject UI |
| `admin/components/products/uncertified/UrnProcessDetail.tsx` | Integration |

## Backend reference

Collection: `urn_process_tab_reviews`, initialized when URN enters `urnStatus = 4`.
