# Backend prompt: Admin URN status updates

Use this document to align the **Nest/API** with the **admin dashboard** flow for approving or rejecting a URN from the un-certified product process screen (`UrnProcessDetail`).

## Problem statement

The existing vendor-facing endpoint (e.g. **`PATCH /products/urn-status`**) typically resolves the product by **logged-in manufacturer** plus **URN**. When an **admin** user calls it, the server may look up the wrong manufacturer or fail with errors such as:

> Product not found with manufacturerId … and urnNo …

Admins need a **dedicated admin route** that updates URN status **by URN (and admin role)**, without requiring a manufacturer-scoped session match.

## What the frontend calls today

| Item | Value |
|------|--------|
| GET (load page) | **`GET /api/admin/products/details/{urn}`** — same payload as `GET /products/details/:urn`, admin auth, lookup by URN only (no manufacturer filter). Optional top-level **`urnStatus`** for timeline; rows still include **`product_details.urnStatus`**. |
| GET override | Set **`NEXT_PUBLIC_ADMIN_URN_DETAILS_GET_PATH`** with `{urn}` placeholder if the path differs. |
| PATCH (approve/reject) | **`PATCH /api/admin/products/urn-status`** |
| PATCH override | **`NEXT_PUBLIC_PATCH_URN_STATUS_PATH`** |
| Auth | Same as other admin routes (e.g. Bearer token for admin users). |

The process page tries **admin details first**, then falls back to **`GET /products/details/{urn}`** if needed.

### Troubleshooting: `403` / “Forbidden resource” on PATCH

That response means the server **received** the request but **refused permission** (not a missing URL). Typical causes:

- JWT is valid but **`RolesGuard`** only allows `admin` / `super_admin`, and the logged-in user has another role (e.g. vendor/manufacturer).
- Login user’s access token does not include the role claims the Nest guard checks.

**Not** fixed by changing the React code alone: the backend must issue a token with the right role, or the guard on `PATCH /api/admin/products/urn-status` must match your admin users.

## Request body (contract to implement)

The admin app sends **only** these fields—**no `remarks` field** and no schema extension for rejection notes; keep your existing product/URN schema unchanged.

```json
{
  "urnNo": "URN-20260303140911",
  "updateStatusType": 1,
  "updateStatusTo": 5
}
```

| Field | Type | Required | Notes |
|-------|------|----------|--------|
| `urnNo` | string | Yes | Full URN string as stored in DB (including `URN-` prefix if that is your canonical format). |
| `updateStatusType` | number | Yes | **1** = approve / advance workflow (frontend constant). **2** = reject (frontend constant). Adjust if you prefer an enum string instead; then coordinate a small frontend change. |
| `updateStatusTo` | number | Yes | Target **`urnStatus`** value after the operation. See workflow milestones below. |

Do **not** require or persist a `remarks` property on this endpoint; the UI does not send it.

## Workflow milestones (must stay in sync with UI)

The admin UI derives the **next** `urnStatus` on approve using this ordered list (see `urnWorkflowMilestones` in the frontend):

| Order | `urnStatus` value | UI label (reference) |
|-------|-------------------|----------------------|
| 1 | `0` | EOI Submitted |
| 2 | `3` | Registration Payment Done |
| 3 | `5` | Process Form In Progress |
| 4 | `7` | Form Verification Done |
| 5 | `8` | Certification Fee Pending |
| 6 | `10` | Certified |

On **approve**, the client sends `updateStatusTo` = the **next** milestone after the current `urnStatus` (or the smallest milestone **greater than** the current value if the current value is not exactly in the list).

On **reject**, the client sends `updateStatusType: 2` and `updateStatusTo: 4` (frontend constant). **Confirm** whether `4` is the correct rejected/pushed-back state in your domain model; if not, tell the frontend team the correct numeric code or change the constant in code.

## Server-side behavior (recommended)

1. **Authenticate** and ensure the caller has an **admin** role (or equivalent guard).
2. **Resolve** all products (or the URN aggregate) associated with `urnNo` **without** binding to the manufacturer from the JWT, unless you intentionally scope by an optional `manufacturerId` for audit.
3. **Validate** the transition: e.g. current `urnStatus` → `updateStatusTo` is allowed for the given `updateStatusType`.
4. **Persist**: update `urnStatus` (and any related product rows or a parent URN record, per your **existing** schema—no new remark fields for this action).
5. **Return** a consistent success envelope, for example:

```json
{
  "success": true,
  "message": "URN status updated",
  "data": {
    "urnNo": "URN-20260303140911",
    "urnStatus": 5
  }
}
```

## Error responses

Return `4xx` with a clear `message` (or your standard error shape) for:

- Invalid or unknown `urnNo`
- Forbidden (non-admin)
- Invalid body (missing required fields or wrong types)
- Illegal transition (e.g. skipping stages, or approving when already at terminal state)

The admin UI surfaces `message` from error responses in toasts.

## Difference from the vendor endpoint (keep both)

| Concern | Vendor `PATCH /products/urn-status` | Admin `PATCH /api/admin/products/urn-status` |
|--------|-------------------------------------|-----------------------------------------------|
| Principal | Manufacturer / vendor session | Admin user |
| Lookup | Often `manufacturerId` + `urnNo` from session | **`urnNo`** (global within admin), optional extra fields if needed |
| Use case | Vendor self-service | Internal review / approve / reject |

Do **not** remove the vendor route if manufacturers still use it; add the admin route as a separate controller method with admin guards.

## Checklist for backend

- [ ] Expose **`PATCH /api/admin/products/urn-status`** (or agreed alias) with admin auth.
- [ ] Accept body fields **only**: `urnNo`, `updateStatusType`, `updateStatusTo` (no `remarks`).
- [ ] Update persistence for all entities tied to that URN as required by your schema **without** adding remark fields for this endpoint.
- [ ] Document numeric meanings of `urnStatus` and confirm **reject** target (`4` vs your model).
- [ ] Expose **`GET /api/admin/products/details/{urn}`** with admin auth (same body shape as vendor details; **`urnStatus`** as number on rows and optionally at response root for the timeline).
- [ ] After **`PATCH /api/admin/products/urn-status`**, the next **`GET /api/admin/products/details/{urn}`** should reflect the updated **`urnStatus`**.

## Frontend reference

Implementation: `components/products/uncertified/UrnProcessDetail.tsx` — `adminProductDetailsByUrnPath`, `loadProductDetails`, `PATCH_URN_STATUS_PATH`, `patchAdminUrnStatus`.
