import { test, expect } from "@playwright/test";
import { seedAdminSession, mockAdminAuthAndApiDefaults, mockAdminRbacFull } from "./helpers/adminAuth";
import { certifiedListMockBody, mockCertifiedProductsListApi } from "./helpers/mockCertifiedProductsList";
import {
  MOCK_REQUEST_EOI,
  MOCK_REQUEST_ID,
  MOCK_REQUEST_URN,
  mockProductNameChangeRequestsApi,
  pendingNameChangeRequestRow,
} from "./helpers/mockProductNameChangeRequests";

test.describe("Product Name Change Workflow @admin", () => {
  test.beforeEach(async ({ page }) => {
    await seedAdminSession(page);
    await mockAdminAuthAndApiDefaults(page);
    await mockAdminRbacFull(page);
    await mockProductNameChangeRequestsApi(page);
    await mockCertifiedProductsListApi(page);
  });

  test("PNC-ADM-001: Product name change requests page loads", async ({ page }) => {
    await page.goto("/admin/products/requests");
    await expect(page.getByRole("heading", { name: "Product Name Change Requests" })).toBeVisible();
    await expect(page.getByText(MOCK_REQUEST_URN)).toBeVisible();
    await expect(page.getByText("QA Certified Widget Renamed")).toBeVisible();
  });

  test("PNC-ADM-002: Pending request shows Approve and Reject actions", async ({ page }) => {
    await page.goto("/admin/products/requests");
    await expect(page.getByRole("button", { name: "Approve request" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Reject request" })).toBeVisible();
  });

  test("PNC-ADM-003: Search filters requests client-side", async ({ page }) => {
    await page.goto("/admin/products/requests");
    await page.getByPlaceholder("Search by Current Name / New Product Name / URN").fill("nonexistent-xyz");
    await expect(page.getByText("No matching requests found.")).toBeVisible();
  });

  test("PNC-ADM-003b: Search matches long and partial product names", async ({ page }) => {
    await mockProductNameChangeRequestsApi(page, [
      {
        ...pendingNameChangeRequestRow(),
        currentName: "12 DOOR INDUSTRIAL LOKER SIZE-915W480 D 1980 H Demo Naveen QA",
        requestedName: "12 DOOR INDUSTRIAL LOKER SIZE-915W480 D 1980 H Demo Naveen QA Updated",
      },
    ]);
    await page.goto("/admin/products/requests");
    const search = page.getByPlaceholder("Search by Current Name, New Product Name, URN");
    await search.fill("12 DOOR INDUSTRIAL LOKER SIZE-915W480 D 1980 H Demo Naveen QA");
    await expect(page.getByText("12 DOOR INDUSTRIAL LOKER SIZE-915W480 D 1980 H Demo Naveen QA")).toBeVisible();
    await search.fill("INDUSTRIAL LOKER");
    await expect(page.getByText("12 DOOR INDUSTRIAL LOKER SIZE-915W480 D 1980 H Demo Naveen QA")).toBeVisible();
  });

  test("PNC-ADM-004: Approve request opens confirmation modal", async ({ page }) => {
    await page.goto("/admin/products/requests");
    await page.getByRole("button", { name: "Approve request" }).click();
    await expect(page.getByText(/Approve product name change request/i)).toBeVisible();
  });

  test("PNC-ADM-005: Approve request — PATCH status approved", async ({ page }) => {
    let patchBody: Record<string, unknown> | null = null;
    await page.route(`**/api/admin/products/requests/${MOCK_REQUEST_ID}/status**`, async (route) => {
      patchBody = route.request().postDataJSON() as Record<string, unknown>;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, message: "Request approved" }),
      });
    });
    await page.goto("/admin/products/requests");
    await page.getByRole("button", { name: "Approve request" }).click();
    await page.getByRole("button", { name: /^approve$/i }).click();
    await expect.poll(() => patchBody?.status).toBe("approved");
  });

  test("PNC-ADM-006: Reject request requires remarks", async ({ page }) => {
    await page.goto("/admin/products/requests");
    await page.getByRole("button", { name: "Reject request" }).click();
    await expect(page.getByText(/Reject product name change request/i)).toBeVisible();
    await page.getByRole("button", { name: /^reject$/i }).click();
    await expect(page.getByText(/Reject product name change request/i)).toBeVisible();
  });

  test("PNC-ADM-007: Reject request — PATCH with adminRemarks", async ({ page }) => {
    let patchBody: Record<string, unknown> | null = null;
    await page.route(`**/api/admin/products/requests/${MOCK_REQUEST_ID}/status**`, async (route) => {
      patchBody = route.request().postDataJSON() as Record<string, unknown>;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, message: "Request rejected" }),
      });
    });
    await page.goto("/admin/products/requests");
    await page.getByRole("button", { name: "Reject request" }).click();
    await page.getByPlaceholder("Enter Remarks").fill("Name does not match registration documents");
    await page.getByRole("button", { name: /^reject$/i }).click();
    await expect.poll(() => patchBody?.status).toBe("rejected");
    expect(patchBody?.adminRemarks).toContain("registration documents");
  });

  test("PNC-ADM-008: View EOI details from request row", async ({ page }) => {
    await page.route("**/api/admin/products/list**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(certifiedListMockBody()),
      });
    });
    await page.goto("/admin/products/requests");
    await page.getByRole("button", { name: "View EOI details" }).click();
    await expect(page.getByText(MOCK_EOI)).toBeVisible();
  });

  test("PNC-ADM-009: Approved request hides Approve/Reject actions", async ({ page }) => {
    await mockProductNameChangeRequestsApi(page, [
      { ...pendingNameChangeRequestRow(), status: "approved" },
    ]);
    await page.goto("/admin/products/requests");
    await expect(page.getByRole("button", { name: "Approve request" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Reject request" })).toHaveCount(0);
  });
});
