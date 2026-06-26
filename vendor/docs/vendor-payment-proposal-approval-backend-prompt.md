# Backend prompt: Vendor registration fee proposal approval

Use this document to align the **Nest/API** with the **vendor portal** payment tab (`vendor/app/urn-details/[urn]` → **PAYMENT** tab → registration fee).

## Problem statement

When an **admin** raises a **registration fee** with a **proposal document**, the vendor must **approve or reject** that proposal before seeing fee breakdown and submitting payment proof (mode, reference, cheque/TDS files).

If the vendor **rejects** the proposal, the workflow **stops** until an **admin uploads a new proposal document** (revised quote/file). The vendor cannot approve or pay against the rejected file alone—they must review the **new** upload.

The vendor frontend already calls a dedicated endpoint and reads new fields on each payment object in URN details.

## Database / model changes

Add columns on the **payments** collection/table (or equivalent), scoped per URN + `paymentType`:

| Column | Type | Default | Notes |
|--------|------|---------|--------|
| `vendor_proposal_approval_status` | `number` (tinyint) | `0` | **0** = pending review, **1** = approved, **2** = rejected |
| `proposal_rejection_remarks` | `string` (optional) | `null` | Set when vendor rejects; optional on reject |

**On admin create** of a registration payment with `proposalFile` uploaded, set `vendor_proposal_approval_status = 0`.

**On admin re-upload after vendor rejection** (see workflow below), set `vendor_proposal_approval_status = 0` again so the vendor can review the new document. Clear `proposal_rejection_remarks` on the payment row (optional: copy previous remarks into activity log only for audit).

Expose in API responses using **camelCase** and/or **snake_case** (frontend accepts both):

- `vendorProposalApprovalStatus` / `vendor_proposal_approval_status`
- `proposalRejectionRemarks` / `proposal_rejection_remarks`

Include these fields wherever payments are returned today, especially:

- `GET /products/details/{urn}` (vendor URN details — `payments[]`)
- `GET /payments` (vendor payment history list)
- Admin `GET /api/admin/products/details/{urn}` if payments are embedded there

## Workflow after vendor rejection (admin must re-upload)

```mermaid
stateDiagram-v2
  [*] --> PendingReview: Admin uploads proposal (status 0)
  PendingReview --> Approved: Vendor approves (1)
  PendingReview --> Rejected: Vendor rejects (2)
  Approved --> PaymentSubmitted: Vendor submits payment proof
  Rejected --> PendingReview: Admin uploads NEW proposal file (reset to 0)
  Rejected --> Rejected: Vendor cannot approve old file without admin re-upload
```

| Step | Actor | Action | `vendor_proposal_approval_status` | `proposalFile` |
|------|--------|--------|-----------------------------------|----------------|
| 1 | Admin | Creates registration payment + proposal | **0** (pending) | Initial file |
| 2a | Vendor | Approves | **1** | Same file |
| 2b | Vendor | Rejects (optional remarks) | **2** | Same file (frozen for vendor) |
| 3 | Admin | **Must upload a new proposal document** (replace file and/or update amounts) | Reset to **0** | **New** file path |
| 4 | Vendor | Approves or rejects again | **1** or **2** | New file |

### Rules for admin when `vendor_proposal_approval_status === 2`

1. **Do not** allow vendor to change rejection to approval without a **new** admin proposal upload (server should keep status **2** until admin acts).
2. Admin payment create/update endpoint (existing admin registration fee flow, e.g. create or update registration payment on URN) must support **replacing `proposalFile`** when status is **2**.
3. On successful **new proposal upload** by admin:
   - Set `vendor_proposal_approval_status = 0`
   - Clear `proposal_rejection_remarks` (recommended on payment row)
   - Keep `paymentStatus = 0` (still awaiting vendor payment proof)
   - Optionally store `previousProposalFile` or version history if you need audit trail
   - Activity log: e.g. `admin_proposal_reuploaded` with metadata `{ paymentType, previousProposalFile, newProposalFile }`
4. Admin UI should show a clear state when status is **2**, e.g. “Vendor rejected proposal — upload a revised proposal document,” and require file upload before the fee is sent back to the vendor for review.

### Rules for vendor when status is **2**

- Show rejection message and remarks; **hide** payment amounts and submit form (already implemented).
- **Do not** expose Approve/Reject on the **old** proposal as a way to proceed without admin re-upload (optional: hide Approve/Reject entirely until status returns to **0** after admin re-upload).

## Admin endpoint changes (existing registration payment APIs)

Extend the **admin** handler that creates/updates registration payment + `proposalFile` (multipart or JSON + file):

| Condition | Behavior |
|-----------|----------|
| New payment | Set `vendor_proposal_approval_status = 0` |
| Update with **new** `proposalFile` while status is **2** | Reset `vendor_proposal_approval_status = 0`, clear remarks, replace stored file |
| Update amounts only while status is **2** without new file | **Reject** with 400 — vendor rejected the **document**; admin must re-upload proposal |
| Update while status is **0** or **1** and vendor has not paid | Allow per existing rules; changing file after **1** should reset to **0** (vendor must re-approve) |

Return updated payment including `vendorProposalApprovalStatus` so admin Payment tab reflects “awaiting vendor review” after re-upload.

## New endpoint (vendor)

| Item | Value |
|------|--------|
| Method | **PATCH** |
| Path | **`/payments/{urnNo}/vendor-proposal-approval`** |
| Auth | Vendor/manufacturer session; caller must own the URN |

### Request body

```json
{
  "paymentType": "registration",
  "vendorProposalApprovalStatus": 1,
  "proposalRejectionRemarks": "Optional reason when status is 2"
}
```

| Field | Type | Required | Notes |
|-------|------|----------|--------|
| `paymentType` | string | Yes | **`registration`** (required now). **`certification`** if you extend the same flow later. |
| `vendorProposalApprovalStatus` | number | Yes | **1** = approve, **2** = reject. Do not accept **0** from client (pending is server default only). |
| `proposalRejectionRemarks` | string | No | Recommended when status is **2**; max length per your standards (e.g. 500). |

### Validation rules

1. Resolve payment row for `{urnNo}` + `paymentType` for the logged-in manufacturer.
2. Payment must exist and have a **proposal file** (`proposalFile` not empty).
3. `paymentStatus` must be **0** (created / awaiting vendor) or **3** (rejected by admin—vendor may re-review if you reset approval on admin reject). Coordinate with product: frontend treats admin-rejected (`3`) + vendor-approved as allowing resubmit of payment proof.
4. **Approve (1):** only allowed if `vendor_proposal_approval_status` is **0** (pending). **Not** allowed when status is **2** (rejected)—admin must re-upload proposal first (backend returns 400).
5. **Reject (2):** only allowed if status is **0**; persist remarks if provided. After reject, status stays **2** until admin re-upload resets to **0**.
6. Rejecting must **not** change `paymentStatus` to completed; keep **0** until vendor submits payment details via existing `PATCH /payments/{urnNo}`.
7. Vendor cannot PATCH approval again while status is **2** (no toggle reject → approve without new admin file).
8. Return updated payment object in your standard success envelope.

### Example success response

```json
{
  "success": true,
  "message": "Proposal approval updated",
  "data": {
    "urnNo": "URN-20260514165917",
    "paymentType": "registration",
    "vendorProposalApprovalStatus": 1,
    "proposalRejectionRemarks": null
  }
}
```

### Error cases (suggested)

| HTTP | When |
|------|------|
| 404 | URN/payment not found or not owned by vendor |
| 400 | Invalid status, missing proposal, approve/reject while status is **2** without admin re-upload, duplicate reject |
| 403 | Wrong role / URN not assigned to manufacturer |

## Activity log

Write an **activity log** entry on approve and reject (same mechanism you use for URN/payment status changes elsewhere).

Suggested fields:

| Field | Example |
|-------|---------|
| `urnNo` | `URN-20260514165917` |
| `entityType` | `payment` |
| `entityId` | payment `_id` or `paymentId` |
| `action` | `vendor_proposal_approved` / `vendor_proposal_rejected` |
| `performedBy` | vendor user id + manufacturer id |
| `metadata` | `{ "paymentType": "registration", "vendorProposalApprovalStatus": 1, "proposalRejectionRemarks": null }` |
| `createdAt` | server timestamp |

Admin activity timeline should show human-readable text, e.g.:

- “Vendor approved registration fee proposal”
- “Vendor rejected registration fee proposal: {remarks}”
- “Admin uploaded revised registration fee proposal” (after vendor rejection)

Vendor-visible timeline (if applicable): same events scoped to their URN.

## Existing payment submit endpoint

**`PATCH /payments/{urnNo}`** (vendor submits cheque/NEFT proof) should enforce server-side:

- Reject update if `paymentType === 'registration'` and `vendor_proposal_approval_status !== 1`.
- Message: e.g. `Approve the proposal before submitting payment details`.

Frontend also guards this client-side via `canVendorSubmitPaymentDetails()`.

## Backward compatibility

Legacy rows without `vendor_proposal_approval_status`:

- If `paymentStatus` is **1** or **2** (submitted/completed), treat as **approved** (1) so old URNs keep working.
- If `paymentStatus` is **0** and `proposalFile` exists, treat as **pending** (0).

## Frontend reference (already implemented)

| File | Purpose |
|------|---------|
| `vendor/lib/paymentProposalApproval.ts` | Status resolution + submit gate |
| `vendor/services/payment.service.ts` | `setVendorProposalApproval()` |
| `vendor/components/payments/RegistrationPaymentPanel.tsx` | Approve/Reject UI; amounts + submit only after approve |
| `vendor/app/urn-details/[urn]/page.tsx` | Handlers + payment tab wiring |

## Test checklist for backend

- [ ] Admin creates registration payment with proposal → status **0** on payment row.
- [ ] Vendor PATCH approve → status **1**, activity log entry, URN details returns field.
- [ ] Vendor PATCH reject with remarks → status **2**, remarks stored, activity log entry.
- [ ] While status **2**, vendor PATCH approve → **400** (must wait for admin re-upload).
- [ ] While status **2**, admin update **without** new proposal file → **400**.
- [ ] While status **2**, admin uploads **new** `proposalFile` → status reset to **0**, remarks cleared, activity log `admin_proposal_reuploaded`.
- [ ] After admin re-upload, vendor can approve (**1**) or reject (**2**) again on the **new** file.
- [ ] Vendor cannot `PATCH /payments/{urn}` for proof until status **1**.
- [ ] After vendor submits proof (`paymentStatus` 1), approval remains **1** on read APIs.
- [ ] Legacy payments without column still load and submit if already in status 1/2.

## Admin frontend follow-up (separate task)

Admin `UrnProcessDetail` Payment tab should read `vendorProposalApprovalStatus === 2` and prompt admin to **re-upload proposal document** before expecting vendor action. Backend contract above is the source of truth; wire UI once API returns the field on admin URN details.
