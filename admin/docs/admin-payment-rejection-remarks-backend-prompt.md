# Backend prompt: Admin payment rejection remarks

Use this document to align the **Nest/API** with the **admin** and **vendor** portals when an admin **rejects** a vendor-submitted payment (`paymentStatus` → **3**).

This is **separate** from vendor proposal rejection (`vendorProposalApprovalStatus` = **2**, field `proposalRejectionRemarks`).

## Problem statement

When admin clicks **Reject** on a payment in **Pending** review (`paymentStatus` = **1**), the UI now requires **rejection remarks** and sends them on the existing payment PATCH. The vendor must see those remarks when resubmitting payment proof.

## Database / model changes

Add on the **payments** collection/table (per URN + `paymentType`):

| Column | Type | Default | Notes |
|--------|------|---------|--------|
| `payment_rejection_remarks` | `string` | `null` | Required when admin sets `paymentStatus` to **3**; clear or overwrite on next admin reject |

Expose in API responses (camelCase and/or snake_case):

- `paymentRejectionRemarks` / `payment_rejection_remarks`
- Optional alias: `adminPaymentRejectionRemarks` / `admin_payment_rejection_remarks` (same value; frontend accepts any)

**Do not** reuse `proposal_rejection_remarks` for admin payment reject—that field is for **vendor** rejecting the **proposal document**.

## Existing endpoint to extend

| Item | Value |
|------|--------|
| Method | **PATCH** |
| Path | **`/payments/{urnNo}`** (admin auth; same as today for approve/reject payment) |
| Used by | Admin `UrnProcessDetail` → `patchPaymentStatusByUrn(3)` |

### Request body (admin reject payment)

```json
{
  "paymentStatus": 3,
  "paymentRejectionRemarks": "Cheque image is unclear. Please upload a readable copy."
}
```

| Field | Type | Required | Notes |
|-------|------|----------|--------|
| `paymentStatus` | number | Yes | **3** = rejected (per your existing enum) |
| `paymentRejectionRemarks` | string | **Yes when `paymentStatus` is 3** | Non-empty after trim; max length e.g. **500** |

### Request body (admin approve payment)

```json
{
  "paymentStatus": 2
}
```

Remarks not required on approve. Optionally clear `payment_rejection_remarks` when approving.

### Validation rules

1. Caller must be **admin** (or role allowed to PATCH payment by URN).
2. Payment must exist for `{urnNo}` (and `paymentType` if you scope PATCH by type).
3. Reject (**3**):
   - Only allowed from **1** (pending vendor submission) unless your workflow allows other transitions.
   - **`paymentRejectionRemarks`** required; return **400** if missing/blank.
   - Persist remarks on the payment row.
4. Approve (**2**):
   - Existing rules unchanged.
5. Return updated payment in success envelope including `paymentRejectionRemarks`.

### Example success response

```json
{
  "success": true,
  "message": "Payment rejected",
  "data": {
    "urnNo": "URN-20260514165917",
    "paymentType": "registration",
    "paymentStatus": 3,
    "paymentRejectionRemarks": "Cheque image is unclear. Please upload a readable copy."
  }
}
```

## Activity log

On admin reject with remarks, append an activity log entry, e.g.:

| Field | Example |
|-------|---------|
| `action` | `admin_payment_rejected` |
| `metadata` | `{ "paymentType": "registration", "paymentStatus": 3, "paymentRejectionRemarks": "..." }` |

Human-readable text: **“Admin rejected payment: {remarks}”**

## Vendor-facing reads

Include `paymentRejectionRemarks` on:

- `GET /products/details/{urn}` → `payments[]`
- Any vendor payment list/detail used on URN Payment tab

Vendor UI shows remarks when `paymentStatus === 3` and proposal was already approved (resubmit flow).

## Field distinction (important)

| Scenario | Status field | Remarks field |
|----------|--------------|---------------|
| Vendor rejects **proposal** | `vendor_proposal_approval_status` = **2** | `proposal_rejection_remarks` |
| Admin rejects **payment proof** | `payment_status` = **3** | `payment_rejection_remarks` |

## Frontend reference (implemented)

| App | File | Behavior |
|-----|------|----------|
| Admin | `UrnProcessDetail.tsx` | `promptPaymentRejectionRemarks()` before PATCH with status 3 |
| Vendor | `RegistrationPaymentPanel.tsx`, `urn-details/[urn]/page.tsx` | Shows admin remarks on rejected payment |
| Vendor | `lib/paymentRejectionRemarks.ts` | Reads remarks from payment object |

## Test checklist

- [ ] PATCH reject without `paymentRejectionRemarks` → **400**
- [ ] PATCH reject with remarks → status **3**, remarks stored, activity log
- [ ] Vendor GET URN details returns remarks on payment row
- [ ] PATCH approve does not require remarks
- [ ] `proposal_rejection_remarks` unchanged when admin rejects payment
