import { test, expect } from "@playwright/test";
import { seedAdminSession, mockAdminAuthAndApiDefaults, mockAdminRbacFull } from "./helpers/adminAuth";
import {
  MOCK_EOI,
  MOCK_MANUFACTURER,
  MOCK_PRODUCT_ID,
  MOCK_URN,
  mockActiveCategories,
  mockCertifiedProductsListApi,
} from "./helpers/mockCertifiedProductsList";

test.describe("Certified Products Management @admin", () => {
  test.beforeEach(async ({ page }) => {
    await seedAdminSession(page);
    await mockAdminAuthAndApiDefaults(page);
    await mockAdminRbacFull(page);
    await mockCertifiedProductsListApi(page);
    await mockActiveCategories(page);
  });

  test("CP-ADM-001: Certified products list loads with hierarchy", async ({ page }) => {
    await page.goto("/admin/products/certified");
    await expect(page.getByRole("heading", { name: "Certified Products" })).toBeVisible();
    await expect(page.getByText(MOCK_MANUFACTURER)).toBeVisible();
  });

  test("CP-ADM-002: Expand manufacturer and URN shows EOI row", async ({ page }) => {
    await page.goto("/admin/products/certified");
    await page.getByText(MOCK_MANUFACTURER).click();
    await page.getByText(MOCK_URN).click();
    await expect(page.getByText(MOCK_EOI)).toBeVisible();
    await expect(page.getByText("QA Certified Widget")).toBeVisible();
  });

  test("CP-ADM-003: Search input filters list via API", async ({ page }) => {
    let lastSearch = "";
    await page.route("**/api/admin/products/list**", async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      const body = route.request().postDataJSON() as { search?: string };
      lastSearch = String(body?.search ?? "");
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: { manufacturers: [], total: 0, page: 1, limit: 10 },
        }),
      });
    });
    await page.goto("/admin/products/certified");
    await page.getByPlaceholder("Search URN, EOI, or product name").fill(MOCK_URN);
    await page.waitForTimeout(500);
    expect(lastSearch).toContain(MOCK_URN);
  });

  test("CP-ADM-004: View EOI opens details modal", async ({ page }) => {
    await page.goto("/admin/products/certified");
    await page.getByText(MOCK_MANUFACTURER).click();
    await page.getByText(MOCK_URN).click();
    await page.getByRole("button", { name: "View EOI" }).click();
    await expect(page.getByText(MOCK_EOI)).toBeVisible();
    await expect(page.getByText("QA Certified Widget")).toBeVisible();
  });

  test("CP-ADM-005: Edit certified product drawer opens", async ({ page }) => {
    await page.goto("/admin/products/certified");
    await page.getByText(MOCK_MANUFACTURER).click();
    await page.getByText(MOCK_URN).click();
    await page.getByRole("button", { name: "Edit product" }).click();
    await expect(page.getByRole("dialog", { name: "Edit Certified Product" })).toBeVisible();
    await expect(page.getByLabel("PRODUCT NAME:")).toHaveValue("QA Certified Widget");
  });

  test("CP-ADM-006: Edit certified product — validation blocks empty name", async ({ page }) => {
    await page.goto("/admin/products/certified");
    await page.getByText(MOCK_MANUFACTURER).click();
    await page.getByText(MOCK_URN).click();
    await page.getByRole("button", { name: "Edit product" }).click();
    await page.getByLabel("PRODUCT NAME:").fill("");
    await page.getByRole("button", { name: /save/i }).click();
    await expect(page.getByRole("dialog", { name: "Edit Certified Product" })).toBeVisible();
  });

  test("CP-ADM-007: Edit certified product — successful PATCH", async ({ page }) => {
    let patched = false;
    await page.route(`**/api/admin/products/certified/${MOCK_PRODUCT_ID}**`, async (route) => {
      if (route.request().method() === "PATCH") patched = true;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, message: "Certified product updated" }),
      });
    });
    await page.goto("/admin/products/certified");
    await page.getByText(MOCK_MANUFACTURER).click();
    await page.getByText(MOCK_URN).click();
    await page.getByRole("button", { name: "Edit product" }).click();
    await page.getByLabel("PRODUCT NAME:").fill("QA Certified Widget Updated");
    await page.getByLabel("VALID TILL DATE:").fill("2028-06-30");
    await page.getByRole("button", { name: /save/i }).click();
    await expect.poll(() => patched).toBe(true);
  });

  test("CP-ADM-008: URN details navigates to read-only certified process page", async ({ page }) => {
    await page.route(`**/api/admin/products/details/${encodeURIComponent(MOCK_URN)}**`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            product_details: {
              urnNo: MOCK_URN,
              eoiNo: MOCK_EOI,
              productName: "QA Certified Widget",
              urnStatus: 11,
              productStatus: 2,
            },
          },
        }),
      });
    });
    await page.goto("/admin/products/certified");
    await page.getByText(MOCK_MANUFACTURER).click();
    await page.getByRole("button", { name: "Go to URN Details" }).first().click();
    await expect(page).toHaveURL(new RegExp(`/admin/products/certified/urn/${encodeURIComponent(MOCK_URN)}`));
  });

  test("CP-ADM-009: Export triggers download when list has data", async ({ page }) => {
    await page.route("**/api/admin/products/export**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers: {
          "content-disposition": 'attachment; filename="products_export.xlsx"',
        },
        body: Buffer.from("PK\x03\x04"),
      });
    });
    await page.goto("/admin/products/certified");
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: /export/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.xlsx$/i);
  });
});
