# Backend prompt: Admin notifications — list, mark one seen, mark all seen, accurate `unreadCount`

 The **admin portal** (`admin/`) calls these routes only (not `/vendor/notifications/*`).

**Frontend reference:** `admin/lib/notifications.ts`, `admin/docs/notifications-api.md`

---

## Problem summary

| Admin action | Expected | Actual / risk today |
|--------------|----------|---------------------|
| Bell badge shows unread count | `unreadCount` decreases when notifications are read | Badge stays at old number if `unreadCount` is missing or stale |
| Open notifications page | All admin notifications become `seen: true`; badge → **0** | Items stay unread; badge unchanged |
| Click one notification in bell | That notification `seen: true`; on full page visit, **all** marked read | `PATCH` may 404 or `id` mismatch if not Mongo `_id` |
| Frontend sent `GET ...?seen=false` | Optional filter **or** omit from Swagger | Request **fails (404)** — do not require this param |

---

## Official admin routes (Swagger)

Use the **Admin** section only (remove or hide legacy Vendor Notifications from Swagger if duplicated).

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/admin/notifications` | Paginated in-app feed for logged-in admin |
| `PATCH` | `/admin/notifications/{id}/seen` | Mark **one** notification read (`id` = MongoDB `_id`) |
| `PATCH` | `/admin/notifications/seen-all` | Mark **all** notifications read for this admin (**implement this**) |

---

## `GET /admin/notifications`

### Query parameters

| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `page` | number | No | Default `1` |
| `limit` | number | No | Default `20` |
| `range` | string | No | `all` \| `today` \| `week` \| `30d` \| `90d` — time window filter |

**Do not require** `seen` as a query filter unless you document it and return **200**. The admin UI no longer sends `seen=false` (that call was failing in Network tab).

Optional future filter (only if supported):

| Param | Type | Description |
|-------|------|-------------|
| `seen` | boolean | `true` = only read, `false` = only unread — must return 200 when used |

### Response shape (required fields for UI)

```json
{
  "data": [
    {
      "_id": "674a1b2c3d4e5f6789012345",
      "title": "New vendor registration",
      "message": "Vendor XYZ submitted documents.",
      "name": "System",
      "role": "Admin",
      "createdAt": "2026-05-20T10:30:00.000Z",
      "seen": 0
    }
  ],
  "totalCount": 42,
  "currentPage": 1,
  "totalPages": 3,
  "unreadCount": 3
}
```

### Rules

1. **`_id`** — Always expose MongoDB `_id` on each row (string). The UI uses it for `PATCH /admin/notifications/{id}/seen`.
2. **`seen`** — **Number** on each item: **`0` = unseen**, **`1` = seen**. Store in Mongo as `0`/`1` (not boolean). UI normalizes legacy booleans defensively via `normalizeSeen()`.
3. **`unreadCount`** — **Required at root.** Count of notifications for **this admin** where `seen === false`. Must update immediately after any mark-seen operation (single or bulk).
4. **Auth** — Only return notifications belonging to the authenticated admin user (or admin role inbox — match your product rule).
5. **Pagination** — `totalCount` = total rows matching `range` filter (not just current page). `totalPages` = `ceil(totalCount / limit)`.

---

## `PATCH /admin/notifications/{id}/seen`

### Path

- `{id}` = MongoDB `_id` of the notification document (24-char hex string).

### Behavior

1. Verify notification exists and belongs to the current admin context.
2. Set `seen: 1` (and optionally `seenAt: new Date()`).
3. Return **200** with updated document or `{ success: true }`.
4. **404** if id invalid or not found.
5. **401/403** if not authenticated / not allowed.

### Example

```http
PATCH /admin/notifications/674a1b2c3d4e5f6789012345/seen
Authorization: Bearer <admin-jwt>
```

```json
{
  "success": true,
  "id": "674a1b2c3d4e5f6789012345",
  "seen": 1
}
```

---

## `PATCH /admin/notifications/seen-all` (new — required for efficient UI)

The admin portal calls this **once** when the user opens `/dashboard/notifications` (including after clicking any item in the bell dropdown or “Read all notifications”).

### Behavior

1. `updateMany` (or equivalent) for all notifications for the current admin where `seen !== 1`.
2. Set `seen: 1` and optional `seenAt`.
3. Return **200**:

```json
{
  "success": true,
  "markedCount": 3
}
```

4. After this, the next `GET /admin/notifications` must return **`unreadCount: 0`**.

### Frontend fallback (temporary)

If `seen-all` returns **404/405**, the portal loops `PATCH .../{id}/seen` for each unread id on the first pages. Implement `seen-all` on the backend to avoid N+1 requests.

---

## How the admin portal uses the API

| User action | API calls |
|-------------|-----------|
| Dashboard load / bell poll | `GET /admin/notifications?range=all&page=1&limit=50` → read `unreadCount` |
| Open bell dropdown | `GET ...&limit=8` |
| Click one row in bell | `PATCH /admin/notifications/{_id}/seen` then navigate to notifications page |
| Open notifications page | `PATCH /admin/notifications/seen-all` (or per-id fallback) then `GET ...&page=1&limit=20` |
| Paginate / change time filter | `GET` only (no re-mark-all on same visit) |

**Important:** `seen=false` in query string was only an attempted unread filter for the badge; it is **removed** from the frontend. Unread count must come from root **`unreadCount`**.

---

## Acceptance tests (backend)

1. Create 3 unread notifications for admin A → `GET` returns `unreadCount: 3`, each `seen: 0`.
2. `PATCH /admin/notifications/{id}/seen` for one id → `GET` returns `unreadCount: 2`, that row `seen: 1`.
3. `PATCH /admin/notifications/seen-all` → `GET` returns `unreadCount: 0`, all rows `seen: 1`.
4. `GET` with `range=today` respects date filter; `unreadCount` reflects filtered set (define product rule and document).
5. Wrong `id` on PATCH → **404**, body unchanged for other rows.
6. Vendor JWT cannot call `/admin/notifications/*` → **403**.

---

## Swagger cleanup

- Document all three routes under **Admin → Notifications**.
- Remove duplicate **Vendor Notifications** list/mark endpoints from admin-facing docs if vendors use a separate module.
- Example `id` in PATCH path: `"674a1b2c3d4e5f6789012345"` with description: MongoDB `_id`.

---

## Optional enhancements

- WebSocket or SSE push to refresh bell count (not required for current UI; polling every 60s).
- `seenAt` timestamp returned on list for audit.
- Index: `{ adminUserId: 1, seen: 1, createdAt: -1 }` for fast unread counts.
