# Backend Prompt: Portal Access Derived From Role Assignment

## Goal

Align backend with the frontend rule:

- **Team member active/inactive** stays independent (existing behavior).
- **Portal access is NOT a separate toggle**.
  - Portal access is **enabled iff the user has an RBAC role assigned**.
  - Portal access is **disabled iff no RBAC role is assigned**.
- **Credentials email is sent only when a role is assigned for the first time** (transition: no role → role assigned).

Frontend is updated to:
- enable portal access automatically when a role is selected
- disable portal access when role is cleared (requires unassign endpoint)
- never send credentials unless a role exists

## Required Backend Changes

### 1) Add “unassign role” endpoint

The frontend needs a way to remove a staff role mapping.

- **Endpoint**: `DELETE /admin/rbac/staff/roles`
- **Body** (JSON):

```json
{ "vendorUserId": "<string>" }
```

- **Behavior**:
  - Deletes/unsets the staff-role mapping for `vendorUserId`
  - Returns `200` even if mapping did not exist (idempotent)
  - Should also clear any derived “effective permissions” caches if present

### 2) Make role assignment authoritative for portal access

Wherever “portal access” is computed server-side (login eligibility / portal session / guard middleware):

- Treat **role assignment presence** as the source of truth.
- Avoid relying on a separate `portalAccess` field stored on the team-member record.

### 3) Credential sending rules

Send credentials only when a role is assigned for the first time.

#### 3.1 On create

If the create flow also assigns a role:
- Generate portal credentials
- Send email

If create has **no role**:
- Do **not** generate/send credentials

#### 3.2 On edit (first-time portal enable)

If a user previously had **no role** and now a role is assigned:
- Generate portal credentials (or re-activate existing account)
- Send email

If role changes from one role to another:
- Do **not** resend credentials (unless you explicitly want that feature)

If role is removed:
- Disable portal access (deny portal login based on “no role” rule)

### 4) Optional: Consolidate role assignment into team-member edit

To reduce client calls (nice-to-have), support role assignment in team-member edit:

- `POST /admin/team-member/edit` can optionally accept `roleId` and update staff-role mapping internally.
- If you implement this, you can keep `/admin/rbac/staff/roles` endpoints for backward compatibility.

### 5) Response payload: include `vendorUserId`

To prevent UI mismatches, include `vendorUserId` in:
- `GET /admin/team-member/list`
- `GET /admin/team-member/:id`
- `POST /admin/team-member/create` response

Accepted field names (frontend supports these):
- `vendorUserId` (preferred)
- `userId` / `staffId` (fallback)

## Acceptance Criteria

- If a staff member has a role mapping, the admin UI shows portal access enabled and the selected role prefilled.
- Clearing the role in admin UI removes the staff-role mapping and portal access becomes disabled.
- Credentials are emailed only on the first role assignment (no-role → role).
- Active/Inactive status continues to behave exactly as today.

