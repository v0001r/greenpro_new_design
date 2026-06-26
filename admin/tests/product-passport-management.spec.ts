import { test, expect } from "@playwright/test";
import { seedAdminSession, mockAdminAuthAndApiDefaults, mockAdminRbacFull } from "./helpers/adminAuth";
import {
  MOCK_EOI,
  MOCK_MANUFACTURER,
  MOCK_PRODUCT_ID,
  MOCK_URN,
  mockCertifiedProductsListApi,
} from "./helpers/mockCertifiedProductsList";

const PASSPORT_TEXT = "<p>Product passport sustainability summary for QA.</p>";

test.describe("Product Passport Management @admin", () => {
  test.beforeEach(async ({ page }) => {
    await seedAdminSession(page);
    await mockAdminAuthAndApiDefaults(page);
    await mockAdminRbacFull(page);
    await mockCertifiedProductsListApi(page);
    await page.route(
      `**/website/public/products/certified/${MOCK_PRODUCT_ID}/passport**`,
      async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true, data: { passport: PASSPORT_TEXT } }),
        });
      }
    );
  });

  test("PSP-ADM-001: Passport upload drawer opens from certified EOI row", async ({ page }) => {
    await page.goto("/admin/products/certified");
    await page.getByText(MOCK_MANUFACTURER).click();
    await page.getByText(MOCK_URN).click();
    await page.getByRole("button", { name: "Passport upload" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByText(MOCK_EOI)).toBeVisible();
  });

  test("PSP-ADM-002: Existing passport loads into editor", async ({ page }) => {
    await page.goto("/admin/products/certified");
    await page.getByText(MOCK_MANUFACTURER).click();
    await page.getByText(MOCK_URN).click();
    await page.getByRole("button", { name: "Passport upload" }).click();
    await expect(page.getByText(/sustainability summary/i)).toBeVisible({ timeout: 15_000 });
  });

  test("PSP-ADM-003: Empty passport can be saved", async ({ page }) => {
    let savedPassport: string | null = null;
    await page.route(
      `**/website/public/products/certified/${MOCK_PRODUCT_ID}/passport**`,
      async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true, data: { passport: "" } }),
        });
      }
    );
    await page.route(`**/api/admin/products/certified/${MOCK_PRODUCT_ID}/passport**`, async (route) => {
      const body = route.request().postDataJSON() as { passport?: string };
      savedPassport = String(body?.passport ?? "");
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, message: "Passport details saved successfully" }),
      });
    });
    await page.goto("/admin/products/certified");
    await page.getByText(MOCK_MANUFACTURER).click();
    await page.getByText(MOCK_URN).click();
    await page.getByRole("button", { name: "Passport upload" }).click();
    await page.getByRole("button", { name: "Save Passport" }).click();
    await expect.poll(() => savedPassport).not.toBeNull();
    expect(savedPassport).toBe("");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("PSP-ADM-004: Save passport — PATCH certified passport API", async ({ page }) => {
    let savedPassport = "";
    await page.route(`**/api/admin/products/certified/${MOCK_PRODUCT_ID}/passport**`, async (route) => {
      const body = route.request().postDataJSON() as { passport?: string };
      savedPassport = String(body?.passport ?? "");
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, message: "Passport details saved successfully" }),
      });
    });
    await page.goto("/admin/products/certified");
    await page.getByText(MOCK_MANUFACTURER).click();
    await page.getByText(MOCK_URN).click();
    await page.getByRole("button", { name: "Passport upload" }).click();
    await page.getByRole("button", { name: "Save Passport" }).click();
    await expect.poll(() => savedPassport.length).toBeGreaterThan(0);
  });

  test("PSP-ADM-005: Close passport drawer without saving", async ({ page }) => {
    await page.goto("/admin/products/certified");
    await page.getByText(MOCK_MANUFACTURER).click();
    await page.getByText(MOCK_URN).click();
    await page.getByRole("button", { name: "Passport upload" }).click();
    await page.getByRole("button", { name: "Close" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});
