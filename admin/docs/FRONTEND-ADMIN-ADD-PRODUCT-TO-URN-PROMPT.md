# Frontend prompt: Admin — Add Product to existing URN (Un-certified)

Implement admin UI to **add a new product (EOI) under an existing URN** on the Un-certified Products flow.

**Depends on backend:** `GET/POST /api/admin/products/urn/{urnNo}/add-product/*` (see `BACKEND-ADMIN-ADD-PRODUCT-TO-URN-PROMPT.md`).

**Do not** call `POST /product-registration/single` for add-to-existing-URN. That endpoint creates a **new URN** and has no `urnNo` in its contract.

---

## Problem statement

Today:

| Current behaviour | Issue |
|-------------------|--------|
| Un-certified **list** has **"+ Add URN"** → `/dashboard/products/un-certified/add` | Misleading label; wrong entry point |
| Add page calls `postProductRegistrationSingle()` → `POST /product-registration/single` | Always creates a **new URN** |
| No URN field on add form | Cannot target existing URN |
| Category is selectable | Must match URN’s locked category |

Required:

| Change | Detail |
|--------|--------|
| Rename | **"Add URN"** → **"Add Product"** |
| Remove from list | No add button on Un-certified **listing** toolbar |
| Add on URN details | **"+ Add Product"** on `UrnProcessDetail` only |
| URN field | Read-only, from route `urnNo` |
| Category | Read-only, from context API |
| Submit | `POST /api/admin/products/urn/{urnNo}/add-product` |

---

## UX flow

### 1. Un-certified list (`/dashboard/products/un-certified`)

**File:** `admin/app/dashboard/products/un-certified/page.tsx`

- **Remove** the green **"+ Add URN"** button from the toolbar (~lines 908–916).
- Keep manufacturer → URN → EOI hierarchy, search, filters, export unchanged.
- **"Go to URN Details"** (play icon) still navigates to `/dashboard/products/un-certified/urn/{urn}`.

### 2. URN details (`/dashboard/products/un-certified/urn/[urn]`)

**File:** `admin/components/products/uncertified/UrnProcessDetail.tsx`

- Add **"+ Add Product"** in the page header (near back button / URN title).
- Show only when `useModuleActions("products").can("create")` or `.can("update")`.
- On click:
  1. Call `GET /api/admin/products/urn/{urnNo}/add-product/context`
  2. If `canAddProduct === false` → toast `blockReason`; do not open form
  3. Else open drawer/modal with form

### 3. Add Product form (drawer or modal)

**Recommended:** Adapt `admin/components/products/AddProductDrawer.tsx` (already titled **"Add Product"** and includes a URN field — currently **not wired** anywhere).

| Field | Behaviour |
|-------|-----------|
| **URN Number** | Read-only, pre-filled from route `urnNo` |
| **Product category** | Read-only label from context (`categoryName`) |
| **Product name** | Required — `productNameValidation` |
| **Product details** | Required — `productDescriptionValidation` |
| **Manufacturing units** | Same as `un-certified/add/page.tsx` — ≥ 1 plant, country/state/city dropdowns |
| **Terms checkbox** | Match current add page if business requires; optional for admin v1 |

**Remove from this form:** vendor selector, free-text manufacturer field (inherited from URN on server).

**Submit label:** `Add product to URN` (not "Register & create URN").

### 4. After success

1. Toast: `Product {eoiNo} added to URN.`
2. Close drawer.
3. Refetch URN details (`GET /api/admin/products/details/{urnNo}`).
4. User can return to list — new EOI appears under same URN (not a new URN row).

---

## Client service

**Create:** `admin/lib/products/addProductToUrn.service.ts`

```typescript
import { api } from "@/lib/api";
import type { ProductRegistrationPlantPayload } from "@/lib/productRegistrationSingleSubmit";

export type AddProductToUrnContext = {
  success: boolean;
  urnNo: string;
  categoryId: string;
  categoryName: string;
  manufacturerId?: string;
  manufacturerName?: string;
  urnStatus?: number;
  existingEoiCount?: number;
  activeEoiCount?: number;
  siblingProductStatuses?: number[];
  defaultProductStatus?: number;
  canAddProduct: boolean;
  blockReason?: string | null;
  suggestedPlants?: ProductRegistrationPlantPayload[];
};

export async function getAddProductToUrnContext(urnNo: string): Promise<AddProductToUrnContext> {
  const { data } = await api.get<unknown>(
    `/api/admin/products/urn/${encodeURIComponent(urnNo.trim())}/add-product/context`
  );
  return data as AddProductToUrnContext;
}

export async function addProductToUrn(
  urnNo: string,
  body: {
    productName: string;
    productDetails: string;
    plants: ProductRegistrationPlantPayload[];
  }
) {
  const { data } = await api.post<unknown>(
    `/api/admin/products/urn/${encodeURIComponent(urnNo.trim())}/add-product`,
    body
  );
  return data as {
    success: boolean;
    urnNo: string;
    productId: string;
    eoiNo: string;
    productStatus: number;
    message?: string;
  };
}
```

---

## File changes

| File | Action |
|------|--------|
| `admin/app/dashboard/products/un-certified/page.tsx` | Remove **"+ Add URN"** button |
| `admin/app/dashboard/products/un-certified/add/page.tsx` | **Deprecate:** redirect to list or remove route — no standalone "create new URN" from admin list in v1 |
| `admin/components/products/uncertified/UrnProcessDetail.tsx` | Add **+ Add Product** button + drawer state |
| `admin/components/products/AddProductDrawer.tsx` | Adapt props: `urnNo`, `categoryName` read-only; remove vendor/mfr; wire `onSave` to `addProductToUrn` |
| `admin/lib/products/addProductToUrn.service.ts` | **New** — context GET + add POST |

**Optional:** Extract shared plant form fields from `un-certified/add/page.tsx` into a small component to avoid duplication between deprecated add page and drawer.

---

## Permissions

```typescript
const { can: canProductsAction } = useModuleActions("products");
const canAddProduct = canProductsAction("create") || canProductsAction("update");
```

- Hide **+ Add Product** when `!canAddProduct`.
- Disable submit while `submitting`.

---

## Error handling

| Case | UI |
|------|-----|
| Context `canAddProduct: false` | Toast `blockReason` |
| 400 validation / category | `formatApiError(e)` toast |
| 404 URN | Toast + optional navigate to list |
| 409 EOI conflict | Toast + refetch details |
| Network | Generic failure toast |

---

## Copy changes

| Old | New |
|-----|-----|
| Add URN | Add Product |
| Add URN (single product) | Add Product |
| Register & create URN | Add product to URN |
| Breadcrumb "Add URN" | Add Product |

---

## Scenarios to verify

### Listing

1. Un-certified list has **no** top-level Add button.
2. Export, Filters, search, pagination still work.

### URN details — happy path

1. Open URN with 2 EOIs → **Add Product** → form shows read-only URN + category from context.
2. Submit valid product + plants → success toast with `eoiNo` → details refresh → new EOI in response.

### Category

1. Category field not editable in form.
2. Matches siblings after list refresh.

### Workflow / status

1. URN process tabs do not reset after add (no forced workflow regression).
2. New EOI in Un-certified list under **same** URN — no new URN row for manufacturer.

### Blocked URN

1. Context returns `canAddProduct: false` → toast on click; form does not open.

### EOI display

1. New EOI shows next sequential number from API response (not client-generated).

### Permissions

1. Role without `products:create` / `update` → no Add Product button.

### Regression

1. Edit EOI on list still uses `PUT /product-registration/{id}` — unchanged.
2. Vendor registration flows unchanged.

---

## Out of scope (v1)

- Add product from list without opening URN details.
- Admin creating a **brand-new URN** (vendor registration or future admin route).
- Bulk add multiple products to one URN in one submit.
- Product image upload on add form (unless backend adds multipart in v1).

---

## Acceptance checklist

- [ ] List toolbar: Add button removed.
- [ ] URN details: **+ Add Product** with permission gate.
- [ ] Form: read-only URN + category; editable name, details, plants.
- [ ] Submits to `POST /api/admin/products/urn/{urnNo}/add-product` only.
- [ ] Does **not** call `POST /product-registration/single` for this flow.
- [ ] Success refreshes URN details; new EOI visible.
- [ ] Error paths show clear toasts.
- [ ] `/dashboard/products/un-certified/add` removed or redirects (no orphaned "Add URN" entry points).
- [ ] All user-facing copy says **Add Product**, not Add URN.
