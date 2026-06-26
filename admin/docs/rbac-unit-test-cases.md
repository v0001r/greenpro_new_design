# RBAC Unit Test Cases (Deep Coverage)

This document defines unit test cases for `admin/lib/rbac.ts`.
It is designed to validate RBAC parsing, normalization, API integration behavior, and failure modes.

## Test Setup

- **Framework**: Jest or Vitest
- **Mock target**: `@/lib/api`
- **Pattern**:
  - Mock `api.get`, `api.post`, `api.patch`
  - Assert call arguments and return values
  - For error tests, use rejected promises and assert thrown behavior or fallback parsing

---

## 1) `parseDuplicateRoleNameError(data)`

### Case 1.1: Returns duplicate message from `message` string
- **Given**: `{ message: "Role name already exists" }`
- **When**: call parser
- **Then**: returns exact message

### Case 1.2: Returns duplicate message from `message` array
- **Given**: `{ message: ["Role", "name", "already", "exists"] }`
- **When**: call parser
- **Then**: returns `"Role name already exists"` (joined string)

### Case 1.3: Returns duplicate message from `error` field
- **Given**: `{ error: "Duplicate role name" }`
- **When**: call parser
- **Then**: returns `"Duplicate role name"`

### Case 1.4: Ignores unrelated errors
- **Given**: `{ message: "Network timeout" }`
- **When**: call parser
- **Then**: returns `null`

### Case 1.5: Requires both name context + duplicate context
- **Given**: `{ message: "Already exists" }`
- **When**: call parser
- **Then**: returns `null` (missing role/name keyword)

### Case 1.6: Handles mixed-case duplicate wording
- **Given**: `{ message: "ROLE NAME UNIQUE CONSTRAINT FAILED" }`
- **When**: call parser
- **Then**: returns original message

### Case 1.7: Empty payload safe fallback
- **Given**: `null`, `undefined`, `42`, `"x"`
- **When**: call parser
- **Then**: returns `null` for each

---

## 2) `parseAnyApiMessage(data)`

### Case 2.1: Uses `message` string first
- **Given**: `{ message: "Invalid payload" }`
- **Then**: `"Invalid payload"`

### Case 2.2: Joins `message` array
- **Given**: `{ message: ["name is required", "permissions required"] }`
- **Then**: `"name is required, permissions required"`

### Case 2.3: Uses `error` when `message` missing
- **Given**: `{ error: "Forbidden" }`
- **Then**: `"Forbidden"`

### Case 2.4: Uses fallback string when neither exists
- **Given**: `{}`, `null`, `{ message: { text: "nope" } }`
- **Then**: `"Something went wrong. Please try again."`

---

## 3) `fetchRbacRoles(onlyActive?)`

### Case 3.1: Reads roles from `{ data: [...] }`
- **Mock**: `api.get` returns `{ data: { data: [validRole] } }`
- **Then**:
  - returns parsed role list
  - `api.get` called with `"/admin/rbac/roles"`

### Case 3.2: Reads roles from top-level array fallback
- **Mock**: `api.get` returns `{ data: [validRole] }`
- **Then**: returns parsed list

### Case 3.3: Drops invalid roles with empty ID
- **Mock**: role object without `id`, `_id`, and `roleId`
- **Then**: role is filtered out

### Case 3.4: Permission normalization converts colon to dot
- **Mock role**: `permissions: ["products:view", "orders:update"]`
- **Then**: permissions become `["products.view", "orders.update"]`

### Case 3.5: Permission dedupe and trim
- **Mock role**: `permissions: [" products:view ", "products:view", ""]`
- **Then**: returns one normalized permission (`products.view`)

### Case 3.6: Status normalization from boolean and string
- **Mock roles**:
  - `status: false` => `inactive`
  - `status: "disabled"` => `inactive`
  - `status: "0"` => `inactive`
  - missing status => `active`
- **Then**: mapped exactly as above

### Case 3.7: `onlyActive = true` filters inactive roles
- **Given**: one active + one inactive role
- **When**: call `fetchRbacRoles(true)`
- **Then**: only active role returned

### Case 3.8: Supports alternative role fields
- **Mock role**:
  - `_id` for ID
  - `roleName` for name
  - `isActive: false`
- **Then**: output uses normalized fields and `inactive` status

### Case 3.9: Empty/unexpected payload safety
- **Mock**: `api.get` returns `{ data: { unexpected: "shape" } }`
- **Then**: returns `[]`

### Case 3.10: Propagates API errors
- **Mock**: `api.get` rejects with error
- **Then**: function rejects with same error

---

## 4) `createRbacRole(payload)`

### Case 4.1: Uses correct endpoint + payload
- **When**: call with valid payload
- **Then**: `api.post("/admin/rbac/roles", payload)` called once

### Case 4.2: Parses response from nested `{ data: role }`
- **Mock**: `{ data: { data: validRole } }`
- **Then**: returns parsed role

### Case 4.3: Parses response from direct body role
- **Mock**: `{ data: validRole }`
- **Then**: returns parsed role

### Case 4.4: Returns `null` for unparseable role
- **Mock**: response without role ID
- **Then**: returns `null`

### Case 4.5: Normalizes permissions in returned role
- **Mock role perms**: `["users:create", "users:create", "users:read"]`
- **Then**: `["users.create", "users.read"]`

### Case 4.6: Propagates create API failures
- **Mock**: `api.post` rejects 409
- **Then**: function rejects (caller handles parser separately)

---

## 5) `updateRbacRole(roleId, payload)`

### Case 5.1: Encodes role ID in endpoint
- **Given**: `roleId = "role/ops admin"`
- **Then**: path called is `/admin/rbac/roles/role%2Fops%20admin`

### Case 5.2: Uses patch payload exactly
- **Then**: second patch argument equals provided payload object

### Case 5.3: Parses nested response role
- **Mock**: `{ data: { data: validRole } }`
- **Then**: returns parsed role

### Case 5.4: Returns `null` if response role invalid
- **Mock**: `{ data: { data: { name: "No ID role" } } }`
- **Then**: returns `null`

### Case 5.5: Propagates API errors
- **Mock**: `api.patch` rejects with 404/500
- **Then**: function rejects

---

## 6) `assignStaffRole(vendorUserId, roleId)`

### Case 6.1: Calls correct endpoint with payload
- **When**: call with `("user-1", "role-1")`
- **Then**: `api.post("/admin/rbac/staff/roles", { vendorUserId: "user-1", roleId: "role-1" })`

### Case 6.2: Resolves to void on success
- **Mock**: resolved `api.post`
- **Then**: await function; value is `undefined`

### Case 6.3: Propagates API failure
- **Mock**: rejected `api.post`
- **Then**: function rejects with same error

---

## 7) `updateStaffRole(vendorUserId, roleId)`

### Case 7.1: Calls patch endpoint with payload
- **Then**: `api.patch("/admin/rbac/staff/roles", { vendorUserId, roleId })`

### Case 7.2: Resolves to void on success
- **Then**: resolved promise with no return value

### Case 7.3: Propagates API failure
- **Then**: rejection bubbles up

---

## 8) `fetchStaffRoles(vendorUserId?)`

### Case 8.1: Endpoint without query when no user ID
- **When**: call `fetchStaffRoles()`
- **Then**: `api.get("/admin/rbac/staff/roles")`

### Case 8.2: Endpoint with encoded `vendorUserId` query
- **Given**: `vendorUserId = "u/1 a"`
- **Then**: called with `/admin/rbac/staff/roles?vendorUserId=u%2F1%20a`

### Case 8.3: Supports array response in `root.data`
- **Mock**: `{ data: { data: [mapping1, mapping2] } }`
- **Then**: both parsed

### Case 8.4: Supports object response in `root.data`
- **Mock**: `{ data: { data: mapping1 } }`
- **Then**: returns single-item array

### Case 8.5: Supports top-level array/object fallback
- **Mock A**: `{ data: [mapping1] }`
- **Mock B**: `{ data: mapping1 }`
- **Then**: both return parsed list

### Case 8.6: User ID extraction priority
- **Given mapping** includes `vendorUserId`, `userId`, `staffId`
- **Then**: output uses first non-empty in priority order:
  1) `vendorUserId`
  2) `userId`
  3) `staffId`
  4) function argument fallback
  5) `"unknown"`

### Case 8.7: Nested ID extraction shapes
- **Given**: IDs as nested objects/arrays:
  - `{ _id: "x" }`
  - `{ id: { $oid: "x" } }`
  - `[{ value: "x" }]`
- **Then**: parser extracts `"x"` in all supported forms

### Case 8.8: Role source fallback from `role` to `roleId` object
- **Given**:
  - empty `role`
  - populated `roleId` object
- **Then**: role metadata read from `roleId` object

### Case 8.9: Permissions source priority
- **Given** multiple permission candidates on mapping:
  1) `permissions`
  2) `effectivePermissions`
  3) `roleSource.permissions`
  4) `roleSource.effectivePermissions`
  5) `data.permissions`
  6) `data.effectivePermissions`
- **Then**: first available source is used

### Case 8.10: Filters empty mapping rows
- **Given** row with no `roleId` and empty permissions
- **Then**: row is dropped

### Case 8.11: Keeps row when role ID missing but permissions present
- **Given** no parseable role ID, permissions present
- **Then**: row retained with `roleId: "unknown"`

### Case 8.12: Role display fields optional
- **Given** empty role name/description
- **Then**: `roleName` and `roleDescription` are `undefined`

### Case 8.13: Permission normalization in mappings
- **Given** mixed values: `[" orders:view ", "orders:view", "orders:update"]`
- **Then**: `["orders.view", "orders.update"]`

### Case 8.14: Propagates API errors
- **Mock**: `api.get` rejects
- **Then**: function rejects

---

## 9) Cross-Cutting Robustness Cases

### Case 9.1: Non-object response bodies
- Validate all parsers with primitives (`string`, `number`, `boolean`) to ensure no runtime throw.

### Case 9.2: Null-safe behavior everywhere
- Ensure all exposed functions handle `null`/`undefined` response shapes without crashing.

### Case 9.3: Unicode / special characters in names and descriptions
- Verify parse functions preserve role metadata text as-is.

### Case 9.4: Large permission arrays
- Input with thousands of permissions should still dedupe and normalize correctly.

### Case 9.5: Deterministic outputs
- Calling parse functions repeatedly with same payload should produce identical outputs.

---

## 10) Example Fixtures

Use these fixtures in test files for readability:

- `validRole`: `{ id: "r1", name: "Manager", description: "Ops manager", permissions: ["orders:view"], status: "active" }`
- `inactiveRole`: `{ id: "r2", name: "Temp", permissions: ["orders:view"], status: "inactive" }`
- `mapping1`: `{ vendorUserId: "u1", roleId: "r1", roleName: "Manager", permissions: ["orders:view"] }`
- `mappingWithNestedIds`: `{ vendorUserId: { id: { $oid: "u-oid" } }, role: { _id: "r-oid", permissions: ["users:create"] } }`

---

## 11) Suggested Test File Layout

- `admin/lib/__tests__/rbac.parsers.test.ts`
  - `parseDuplicateRoleNameError`
  - `parseAnyApiMessage`
- `admin/lib/__tests__/rbac.roles-api.test.ts`
  - `fetchRbacRoles`
  - `createRbacRole`
  - `updateRbacRole`
- `admin/lib/__tests__/rbac.staff-api.test.ts`
  - `assignStaffRole`
  - `updateStaffRole`
  - `fetchStaffRoles`

