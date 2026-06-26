import type { Page } from "@playwright/test";

export const MOCK_PRODUCT_ID = "507f1f77bcf86cd799439011";
export const MOCK_URN = "URN-CP-QA-001";
export const MOCK_EOI = "EOI-CP-QA-001";
export const MOCK_MANUFACTURER = "QA Manufacturer Pvt Ltd";

/** Minimal manufacturer → URN → EOI hierarchy for certified products list tests. */
export function certifiedListMockBody() {
  return {
    success: true,
    data: [
      {
        manufacturer_id: "mfg-qa-1",
        manufacturer_name: MOCK_MANUFACTURER,
        total_urns: 1,
        total_eois: 1,
        urns: [
          {
            urnNo: MOCK_URN,
            urnStatus: "Certified",
            totalEoi: 1,
            eois: [
              {
                _id: MOCK_PRODUCT_ID,
                eoiNo: MOCK_EOI,
                productName: "QA Certified Widget",
                productDetails: "Certified product for Playwright QA",
                categoryName: "Building Materials",
                categoryId: "507f1f77bcf86cd799439012",
                productStatus: 2,
                validTill: "2027-12-31",
              },
            ],
          },
        ],
      },
    ],
    total: 1,
    page: 1,
    limit: 10,
  };
}

export async function mockCertifiedProductsListApi(page: Page) {
  const fulfillList = async (route: import("@playwright/test").Route) => {
    if (route.request().method() !== "POST") return route.continue();
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(certifiedListMockBody()),
    });
  };
  await page.route("**/*", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    if (!/products\/list/i.test(route.request().url())) return route.continue();
    await fulfillList(route);
  });
}

export async function mockActiveCategories(page: Page) {
  await page.route("**/api/admin/categories/active**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        data: [{ _id: "507f1f77bcf86cd799439012", categoryName: "Building Materials" }],
      }),
    });
  });
}
