# Backend API Update Prompt - Manufacturer Logic

Please update the manufacturer APIs so frontend business rules are fully supported.

## Required Business Rules

1. **Verification & Activation Flow**
   - Unverified manufacturer can be verified/activated by admin confirm action.
   - Verified manufacturer can be toggled active/inactive from switch.

2. **Edit Manufacturer Validation**
   - Required fields:
     - `manufacturer_name`
     - `gp_internal_id`
     - `manufacturer_initial`
   - `gp_internal_id` regex:
     - `^[A-Za-z0-9]{4}-\\d{3}$`
     - example: `GPSC-312`
   - Image:
     - required on add
     - optional on edit (if already existing)
     - validate file type and size server-side

3. **Delete Constraints**
   - Verified manufacturer delete allowed only when:
     - `manufacturer_product_count == 0`
     - `manufacturer_vendor_count == 0`
   - Unverified manufacturer delete must be supported via dedicated endpoint.

## Endpoints Needed

### 1) List Manufacturers
`GET /api/manufacturers`

Support filters:
- `page`, `limit`
- `search`
- `manufacturerStatus`
- `vendor_status`
- `scope` — `verified` | `unverified` (preferred over raw `manufacturerStatus` for admin lists)
- `sortBy`, `order`

**Unverified queue (`scope=unverified` or equivalent “pending admin verification” list):**  
Do **not** return manufacturers whose vendor portal user email is still unverified. Apply the same predicate everywhere you build this list (e.g. shared `buildListFilter` / query builder): **include only when `vendorPortalEmailVerified !== false`** (typically require `vendorPortalEmailVerified === true` once the field is persisted).  
Registrations with `manufacturerStatus` “unverified” but `vendorPortalEmailVerified === false` should stay out of the grid until the vendor verifies email; pagination `total` must reflect the filtered set.

Each item in `data[]` should include:
- `_id`
- `manufacturerName`
- `gpInternalId`
- `manufacturerInitial`
- `manufacturerImage` (or equivalent image field)
- `manufacturerStatus`
- `vendor_name`
- `vendor_email`
- `vendor_phone`
- `vendor_status`
- `vendorPortalEmailVerified` (boolean; vendor portal login email verified — required for unverified-list filtering above; accept snake_case `vendor_portal_email_verified` in DB if needed, expose camelCase in API responses)
- `manufacturer_product_count`
- `manufacturer_vendor_count`
- `createdAt`, `updatedAt`

### 2) Update Manufacturer (edit)
`PUT /api/manufacturers/:id`

Accept `multipart/form-data` and/or JSON:
- `manufacturerName` (required)
- `gpInternalId` (required; regex validation)
- `manufacturerInitial` (required)
- `vendor_name`
- `vendor_email`
- `vendor_phone`
- `image` (optional on edit)

Return validation errors with clear field-level messages.

### 3) Verify Unverified Manufacturer
Either one of:
- `PATCH /api/manufacturers/:id/verify`
- or `POST /api/admin/manufacturers/verify_unverified_manufacturer_by_id`

Expected behavior:
- set `manufacturerStatus = 1`
- set `vendor_status = 1`

### 4) Toggle Verified Manufacturer Active/Inactive
Either one of:
- `PATCH /api/manufacturers/:id/status`
- or accept through update endpoint with `vendor_status`

Expected behavior:
- keeps manufacturer verified (`manufacturerStatus = 1`)
- updates `vendor_status` between `0/1`

### 5) Delete Verified Manufacturer with Constraint
`DELETE /api/manufacturers/:id`

Server must block delete if:
- `manufacturer_product_count > 0`
- or `manufacturer_vendor_count > 0`

Return `400/409` with message explaining constraint.

### 6) Delete Unverified Manufacturer (Dedicated)
`POST /api/admin/manufacturers/delete_unverified_manufacturer_by_id`

Payload:
```json
{
  "manufacturer_id": "<id>"
}
```

Should delete only if manufacturer is unverified.

## Response Contract (recommended)

Use consistent shape:
```json
{
  "success": true,
  "message": "Human readable message",
  "data": {}
}
```

For validation / rule failures:
```json
{
  "success": false,
  "message": "Clear error message"
}
```

## Notes for Frontend Compatibility

- Frontend currently consumes camelCase keys for item fields shown above.
- Frontend expects list pagination fields: `total`, `page`, `limit`.
- Frontend passes and expects `manufacturerStatus` and `vendor_status` semantics as defined.
- Dashboard metrics that aggregate by `manufacturerStatus` may still count all manufacturers; if product wants counts to match the unverified grid, apply the same `vendorPortalEmailVerified` rule to those aggregations.
- Any internal report that lists “unverified” manufacturers without the shared list filter should apply the same condition for consistency.

