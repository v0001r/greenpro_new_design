# Submit For Final Review API

This note explains exactly what the frontend calls when the user clicks **Submit for Final Review** in `UrnProcessDetail`.

## Trigger point

- UI action: **Quick View -> Submit for Final Review**
- Handler: `handleSubmitForFinalReview()`
- File: `components/products/uncertified/UrnProcessDetail.tsx`

## API called

- Method: `PATCH`
- Endpoint: `PATCH_URN_STATUS_PATH`
  - Default value: `/api/admin/products/urn-status`
  - Env override: `NEXT_PUBLIC_PATCH_URN_STATUS_PATH`

## Request body sent

```json
{
  "urnNo": "<current_urn>",
  "updateStatusType": "urn_status",
  "updateStatusTo": 6
}
```

Where:

- `updateStatusType: "urn_status"` = URN status update flow
- `updateStatusTo: 6` = submit for final review stage

## Related status mapping in current frontend

- **Resend to vendor** -> `updateStatusTo: 5`
- **Submit for final review** -> `updateStatusTo: 6`

