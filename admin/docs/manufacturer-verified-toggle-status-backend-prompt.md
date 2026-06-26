# Backend Prompt: Fix Verified Manufacturer Status Toggle Validation

## Problem (current)
When admin toggles the **Verified Manufacturer** active/inactive switch, backend responds with validation like:

- `property manufacturerStatus should not exist`
- `property vendor_status should not exist`
- `manufacturer_name is required`
- `gp_internal_id is required`
- `manufacturer_initial is required`

This indicates the API route being used for the toggle is validated as a **full manufacturer update** (requiring name/gp id/initial), and it rejects status fields.

## Goal
Support a **lightweight status toggle** for verified manufacturers without requiring full manufacturer edit fields.

Business rule:
- Manufacturer remains verified: `manufacturerStatus` stays `1`
- Only `vendor_status` changes: `1` (active) / `0` (inactive)

## Recommended Fix (best)
Create a dedicated endpoint for vendor active/inactive.

### Endpoint
`PATCH /api/manufacturers/:id/vendor-status`

### Request (JSON)
```json
{
  "vendor_status": 0
}
```

- Accept only `vendor_status` (required, integer enum `0|1`)
- Do **not** require `manufacturer_name`, `gp_internal_id`, `manufacturer_initial`
- Do not reject `vendor_status` as “should not exist”

### Response (recommended)
```json
{
  "success": true,
  "message": "Vendor status updated",
  "data": {
    "_id": "<id>",
    "vendor_status": 0
  }
}
```

### Validation requirements
- Validate `:id` exists and manufacturer is in **verified** state (`manufacturerStatus == 1`)
- If manufacturer is not verified, return `400/409` with a clear message (e.g. `"Only verified manufacturers can be toggled"`).

## Alternative Fix (acceptable, but less clean)
If you do not want a new endpoint:

### Option A) Allow partial update on existing update route
For `PUT /api/manufacturers/:id` (or switch to `PATCH /api/manufacturers/:id`):

- Make `manufacturer_name`, `gp_internal_id`, `manufacturer_initial` **optional** when request contains only status fields.
- Allow `vendor_status` and `manufacturerStatus` in the schema (do not reject as unknown).
- Prefer not to require multipart/form-data for status-only changes.

Example status-only request:
```json
{
  "vendor_status": 1
}
```

## Notes for Frontend Compatibility
- Frontend is currently toggling by sending `vendor_status` (and sometimes `manufacturerStatus`) without sending the other required fields.
- Frontend expects the toggle to be fast and not fail due to missing edit fields.

