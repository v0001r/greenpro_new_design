import type { Page } from "@playwright/test";

export const MOCK_REQUEST_ID = "req-qa-001";
export const MOCK_REQUEST_URN = "URN-CP-QA-001";
export const MOCK_REQUEST_EOI = "EOI-CP-QA-001";

export function pendingNameChangeRequestRow() {
  return {
    requestId: MOCK_REQUEST_ID,
    urnNo: MOCK_REQUEST_URN,
    eoiNo: MOCK_REQUEST_EOI,
    currentName: "QA Certified Widget",
    requestedName: "QA Certified Widget Renamed",
    reason: "Typo correction for certificate printing",
    status: "pending",
    createdDate: "2026-06-01",
    adminRemarks: "",
  };
}

export async function mockProductNameChangeRequestsApi(
  page: Page,
  rows: unknown[] = [pendingNameChangeRequestRow()]
) {
  const body = JSON.stringify({ success: true, data: rows });
  const fulfillGet = async (route: import("@playwright/test").Route) => {
    if (route.request().method() !== "GET") return route.continue();
    await route.fulfill({ status: 200, contentType: "application/json", body });
  };
  await page.route("**/api/admin/products/requests**", fulfillGet);
  await page.route("**/*", async (route) => {
    if (route.request().method() !== "GET") return route.continue();
    if (!/\/products\/requests/i.test(route.request().url())) return route.continue();
    await fulfillGet(route);
  });
}
