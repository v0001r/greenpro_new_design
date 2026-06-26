import { test, expect } from "@playwright/test";
import { seedAdminSession, mockAdminAuthAndApiDefaults, mockAdminRbacFull } from "./helpers/adminAuth";

const SUMMIT_ID = "summit-qa-001";

function summitListItem() {
  return {
    id: SUMMIT_ID,
    title: "GreenPro Summit 2026",
    slug: "greenpro-summit-2026",
    year: "2026",
    date: "2026-09-15",
    location: "New Delhi",
    status: "draft",
    updatedAt: "2026-06-01T10:00:00Z",
  };
}

async function mockSummitList(page: import("@playwright/test").Page, items: unknown[] = [summitListItem()]) {
  const listBody = JSON.stringify({ success: true, data: items, total: items.length });
  const fulfillList = async (route: import("@playwright/test").Route) => {
    if (route.request().method() !== "GET") return route.continue();
    await route.fulfill({ status: 200, contentType: "application/json", body: listBody });
  };
  await page.route("**/admin/summits/list**", fulfillList);
  await page.route("**/*", async (route) => {
    if (route.request().method() !== "GET") return route.continue();
    if (!/\/summits\/list/i.test(route.request().url())) return route.continue();
    await fulfillList(route);
  });
  await page.route(`**/admin/summits/${SUMMIT_ID}**`, async (route) => {
    if (route.request().method() !== "GET") return route.continue();
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        data: {
          basic: {
            title: "GreenPro Summit 2026",
            slug: "greenpro-summit-2026",
            year: "2026",
            date: "2026-09-15",
            location: "New Delhi",
          },
          banners: [],
          speakers: [],
          sponsors: [],
          pdfs: [],
          richSections: [],
        },
      }),
    });
  });
}

test.describe("Summit CMS @admin", () => {
  test.beforeEach(async ({ page }) => {
    await seedAdminSession(page);
    await mockAdminAuthAndApiDefaults(page);
    await mockAdminRbacFull(page);
    await mockSummitList(page);
  });

  test("SUM-ADM-001: Summit listing page loads", async ({ page }) => {
    await page.goto("/admin/summit");
    await expect(page.getByRole("heading", { name: /summit/i })).toBeVisible();
    await expect(page.getByText("GreenPro Summit 2026")).toBeVisible();
  });

  test("SUM-ADM-002: Search filters summit rows", async ({ page }) => {
    await page.goto("/admin/summit");
    await page.getByPlaceholder(/search/i).fill("nonexistent-summit-xyz");
    await expect(page.getByText("GreenPro Summit 2026")).toHaveCount(0);
  });

  test("SUM-ADM-003: Add summit navigates to create form", async ({ page }) => {
    await page.goto("/admin/summit");
    await page.getByRole("link", { name: "Add Summit" }).click();
    await expect(page).toHaveURL(/\/admin\/summit\/new/);
  });

  test("SUM-ADM-004: Create form shows summit title field", async ({ page }) => {
    await page.goto("/admin/summit/new");
    await expect(page.getByText(/summit title|basic details/i).first()).toBeVisible();
  });

  test("SUM-ADM-005: Edit summit navigates from list row", async ({ page }) => {
    await page.goto("/admin/summit");
    await page.getByRole("link", { name: /edit/i }).first().click();
    await expect(page).toHaveURL(new RegExp(`/admin/summit/${SUMMIT_ID}`));
  });

  test("SUM-ADM-006: Delete summit opens confirmation", async ({ page }) => {
    await page.goto("/admin/summit");
    await page.getByRole("button", { name: "Delete" }).first().click();
    await expect(page.getByText(/delete summit/i)).toBeVisible();
  });

  test("SUM-ADM-007: Status toggle opens confirmation modal", async ({ page }) => {
    await page.goto("/admin/summit");
    await page.getByRole("switch").first().click();
    await expect(page.getByText(/activate|deactivate|summit/i)).toBeVisible();
  });

  test("SUM-ADM-008: View opens summit preview in new tab", async ({ page, context }) => {
    const popupPromise = context.waitForEvent("page");
    await page.goto("/admin/summit");
    await page.getByRole("button", { name: "View" }).first().click();
    const popup = await popupPromise;
    await expect(popup).toHaveURL(new RegExp(`/summit-preview/${SUMMIT_ID}`));
    await popup.close();
  });
});
