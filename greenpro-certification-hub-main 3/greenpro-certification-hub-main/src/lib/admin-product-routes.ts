/** Admin Product module — routes and tab query values */

export const ADMIN_PRODUCTS_BASE = "/admin/products";

export const PRODUCT_PILL_TABS = [
  "verified",
  "unverified",
  "certified",
  "uncertified",
] as const;

export type ProductPillTab = (typeof PRODUCT_PILL_TABS)[number];

export const PRODUCT_VIEW_TABS = [
  ...PRODUCT_PILL_TABS,
  "expired",
  "rejected",
  "test-renewal",
  "request",
] as const;

export type ProductViewTab = (typeof PRODUCT_VIEW_TABS)[number];

export function isProductViewTab(value: string | null): value is ProductViewTab {
  return PRODUCT_VIEW_TABS.includes(value as ProductViewTab);
}

export function productTabUrl(tab: ProductViewTab): string {
  return `${ADMIN_PRODUCTS_BASE}?tab=${tab}`;
}

export const PRODUCT_NAV_CHILDREN: { title: string; url: string }[] = [
  { title: "Un-certified Products", url: productTabUrl("uncertified") },
  { title: "Certified Products", url: productTabUrl("certified") },
  { title: "Expired Products", url: productTabUrl("expired") },
  { title: "Rejected Products", url: productTabUrl("rejected") },
  { title: "Test Renewal (Temp)", url: productTabUrl("test-renewal") },
  { title: "Request", url: productTabUrl("request") },
];

/** Match sidebar child link — pathname-only NavLink would mark every Product child active */
export function isProductNavChildActive(
  childUrl: string,
  pathname: string,
  search: string
): boolean {
  if (!pathname.startsWith(ADMIN_PRODUCTS_BASE)) return false;

  const childTab = new URLSearchParams(childUrl.split("?")[1] ?? "").get("tab") ?? "uncertified";
  const currentTab = new URLSearchParams(search).get("tab") ?? "uncertified";
  return childTab === currentTab;
}

export function parseProductTab(searchParams: URLSearchParams): ProductViewTab {
  const raw = searchParams.get("tab");
  if (raw && isProductViewTab(raw)) return raw;
  return "uncertified";
}

export function isProductPillTab(tab: ProductViewTab): tab is ProductPillTab {
  return PRODUCT_PILL_TABS.includes(tab as ProductPillTab);
}
