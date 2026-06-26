# Backend prompt: Renewal admin tab gating (`urn_status` 14+)

**Give this document to the API/backend team.**

This prompt covers backend work required for **recent admin renew-process UI changes only** — specifically **locking process tabs until payment is approved**. It does **not** change renewal payment form fields, proposal documents, or payment API contracts (see `BACKEND-RENEW-PAYMENTS-DOCUMENTS-BY-CYCLE.md` for cycle-scoped payments).

---

## What changed on the frontend (admin)

On **Renew Process** (`/dashboard/products/renew/urn/{urnNo}/…`):

| Tab | Behaviour |
|-----|-----------|
| **Quick View**, **Payment** | Always accessible |
| **Product Performance**, **Manufacturing**, **Waste Management**, **Innovation**, **Discontinue**, etc. | **Locked** (greyed out + URL redirect to Payment) until `urn_status` is **14 or higher** |

**Vendor** renew tabs are **unchanged** — still use existing vendor rules (unlock at status **14** or **16** only).

Frontend helper: `canAdminAccessRenewProcessTabs()` in `admin/lib/renew/urnStatus.ts`.

---

## Problem if backend is wrong

| Symptom | Likely backend cause |
|---------|----------------------|
| Admin tabs stay locked after payment approve | `urn_status` not set to **14** on approve, or quick-view still returns **12/13** |
| Admin tabs open too early | `urn_status` is **14+** before admin approves payment |
| Tabs locked on new cycle despite prior cert | Response returns certified `urn_status` **11** instead of cycle **12** |
| Tab state wrong after Test Renewal | `urn_status` / `renewalCycleId` not scoped to active cycle |

---

## Renewal `urn_status` codes (admin tab gating)

| Code | Label | Admin process tabs |
|------|-------|-------------------|
| **12** | Renewal Payment Pending | **Locked** |
| **13** | Renewal Payment Submitted | **Locked** |
| **14** | Renewal Payment Approved | **Unlocked** |
| **15** | Check Process Forms | **Unlocked** |
| **16** | Vendor Response Pending | **Unlocked** |
| **17** | Final Verification Pending | **Unlocked** |
| **11** | Verification Completed | **Unlocked** |

Tabs unlock when `urn_status >= 14` (i.e. **14, 15, 16, 17, 11**).

---

## Required backend behaviour

### 1) Cycle-scoped `urn_status` in read APIs

Admin UI loads status from renew quick-view / details for the **active `renewalCycleId`** (URL query `?renewalCycleId=`).

**Endpoints:**

- `GET /renew/admin/quick-view/:urnNo?renewalCycleId=`
- `GET /renew/admin/details/:urnNo?renewalCycleId=`

**Response must include** (names may vary; frontend checks several):

```json
{
  "urnStatus": 12,
  "renewContext": {
    "renewalCycleId": "<activeCycleId>",
    "urnStatus": 12
  }
}
```

Rules:

- Return **`urn_status` for the requested renewal cycle**, not the parent product’s certified status **11** while a renew cycle is in progress.
- When a **new renewal cycle** starts (e.g. test renewal / new cycle), return **`urn_status: 12`** for that cycle until payment workflow advances.
- After admin **approves** renewal payment for that cycle, return **`urn_status: 14`**.

### 2) Status transitions during payment workflow

These transitions drive admin tab locking. Payment row rules stay in `BACKEND-RENEW-PAYMENTS-DOCUMENTS-BY-CYCLE.md`.

| Event | Expected `urn_status` (active cycle) |
|-------|-----------------------------------|
| New renewal cycle created | **12** |
| Admin creates renewal fee (`POST /payments`, `paymentType: renew`) | **12** (stay or set) |
| Vendor submits payment proof (`PATCH /payments/{urn}`) | **13** |
| Admin approves payment (`paymentStatus: 2`) | **14** ← **admin tabs unlock** |
| Admin rejects payment | **12** or **13** (team choice; vendor may resubmit) |

Frontend on approve also calls:

```http
PATCH /renew/urn-status
{
  "urnNo": "URN-…",
  "renewalCycleId": "<activeCycleId>",
  "updateStatusType": "urn_status",
  "updateStatusTo": 14
}
```

Backend should:

- Accept `renewalCycleId` on `PATCH /renew/urn-status`.
- Update status on the **renewal cycle** record (not only the top-level product URN if those differ).
- Idempotently allow approve when already **14**.

### 3) Optional hard guard (recommended)

Reject admin saves to renew process sections when active cycle `urn_status < 14`:

- Product performance, manufacturing, waste, innovation, discontinue endpoints
- Return **403** with a clear message: *"Renewal payment must be approved before editing process sections."*

This prevents direct API access while tabs are locked in the UI.

---

## What does **not** need to change

- Renewal payment **form fields** (quoted/GST/TDS/total, optional supporting document) — unchanged on frontend.
- Payment **status label** mapping (`0` Payment Generated, `1` Pending, etc.) — unchanged.
- Vendor tab gating logic — unchanged.
- Uncertified / registration payment APIs — out of scope.

---

## Acceptance checklist

- [ ] New renewal cycle returns `urn_status: 12` in quick-view for that `renewalCycleId`.
- [ ] Admin quick-view returns cycle-scoped `urn_status`, not stale **11** during active renew.
- [ ] After vendor payment proof submit → `urn_status: 13`; admin tabs remain locked.
- [ ] After admin payment approve → `urn_status: 14`; admin tabs unlock without full page reload issues.
- [ ] `PATCH /renew/urn-status` with `renewalCycleId` + `updateStatusTo: 14` works and persists on cycle.
- [ ] Status **15–17** and **11** keep tabs unlocked on admin.
- [ ] Vendor behaviour unchanged (unlock at **14** or **16** only).

---

## Related docs

| Document | Topic |
|----------|--------|
| `BACKEND-RENEW-PAYMENTS-DOCUMENTS-BY-CYCLE.md` | Cycle-scoped payments & documents |
| `BACKEND-RENEW-COMPLETE-ON-FINAL-REVIEW.md` | Final review → status 11 |
| `admin-urn-status-backend-prompt.md` | General renew URN status PATCH |

---

## Frontend reference

| File | Purpose |
|------|---------|
| `admin/lib/renew/urnStatus.ts` | `canAdminAccessRenewProcessTabs`, status constants |
| `admin/components/renew-process/RenewProcessShell.tsx` | Tab lock + redirect |
| `admin/services/renew/renewUrnStatus.service.ts` | `PATCH /renew/urn-status` on payment approve |
| `admin/context/RenewalContext.tsx` | Reads `urnStatus` from quick-view / renew context |
