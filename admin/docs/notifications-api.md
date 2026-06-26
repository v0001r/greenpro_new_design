# Admin notifications API (frontend contract)

Admin portal only: **`/admin/notifications`** — never `/vendor/notifications/*`.

Auth: `Authorization: Bearer <admin-jwt>` on every call.

## Response wrapper

```json
{
  "success": true,
  "message": "...",
  "data": [ ... ],
  "totalCount": 42,
  "currentPage": 1,
  "totalPages": 3,
  "unreadCount": 3
}
```

Parser: `admin/lib/notifications.ts` → `parseNotificationsListResponse`.

## Endpoints

| Action | Method | Path |
|--------|--------|------|
| List | `GET` | `/admin/notifications` |
| Mark one read | `PATCH` | `/admin/notifications/{_id}/seen` |
| Mark all read | `PATCH` | `/admin/notifications/seen-all` |

`{_id}` = MongoDB ObjectId (24 hex chars). Use **`_id`** from the list row, not `referenceId`.

## `seen` field

Numeric only: **`0` = unseen**, **`1` = seen**. Do not treat as boolean in UI.

```ts
import { isUnread, isRead, normalizeSeen } from "@/lib/notifications";
```

## `GET` query params

| Param | Example | Notes |
|-------|---------|--------|
| `page` | `1` | Default `1` |
| `limit` | `8` / `20` / `50` | Bell: `8`; poll: `50`; page: `20` |
| `range` | `all` | `all` \| `today` \| `week` \| `30d` \| `90d` |

**Do not send** `seen=false` for the badge — use root **`unreadCount`**.

## UI → API mapping

| User action | API |
|-------------|-----|
| App load / bell poll | `GET ?range=all&page=1&limit=50` |
| Open bell | `GET …&limit=8` |
| Click one row | `PATCH /admin/notifications/{_id}/seen` |
| Open notifications page | `PATCH …/seen-all` then `GET …&page=1&limit=20` |
| Paginate / filter | `GET` only |

Backend implementation details: `admin/docs/admin-notifications-seen-backend-prompt.md`.
