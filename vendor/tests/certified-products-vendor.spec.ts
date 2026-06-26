import { test, expect, type Page } from '@playwright/test';

const MOCK_PRODUCT_ID = '507f1f77bcf86cd799439011';
const MOCK_URN = 'URN-CP-VEN-001';
const MOCK_EOI = 'EOI-CP-VEN-001';

async function seedVendorSession(page: Page) {
  await page.context().addCookies([
    { name: 'accessToken', value: 'playwright-fake-access-token', domain: 'localhost', path: '/' },
    { name: 'refreshToken', value: 'playwright-fake-refresh-token', domain: 'localhost', path: '/' },
  ]);
}

async function mockVendorProfile(page: Page) {
  await page.route('**/api/vendor/profile**', async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        data: {
          vendorStatus: 1,
          manufacturerStatus: 1,
          vendorName: 'QA Vendor Co',
          companyName: 'QA Vendor Co',
        },
      }),
    });
  });
}

function certifiedListPayload() {
  return {
    success: true,
    data: {
      products: [
        {
          _id: MOCK_PRODUCT_ID,
          urnNo: MOCK_URN,
          eoiNo: MOCK_EOI,
          productName: 'Vendor Certified Product',
          productDetails: 'QA certified details',
          categoryName: 'Building Materials',
          productStatus: 2,
          validTill: '2027-12-31',
        },
      ],
      pagination: { page: 1, limit: 10, totalCount: 1, totalPages: 1 },
    },
  };
}

async function mockCertifiedList(page: Page) {
  await page.route('**/product-registration/certified**', async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(certifiedListPayload()),
    });
  });
}

test.describe('Certified Products @vendor', () => {
  test.beforeEach(async ({ page }) => {
    await seedVendorSession(page);
    await mockVendorProfile(page);
    await mockCertifiedList(page);
  });

  test('CP-VEN-001: Certified products page loads', async ({ page }) => {
    await page.goto('/vendor/certified-products');
    await expect(page.getByRole('heading', { name: /certified products/i })).toBeVisible();
  });

  test('CP-VEN-002: Expand URN shows EOI row', async ({ page }) => {
    await page.goto('/vendor/certified-products');
    await page.getByText(MOCK_URN).click();
    await expect(page.getByText(MOCK_EOI)).toBeVisible();
    await expect(page.getByText('Vendor Certified Product')).toBeVisible();
  });

  test('CP-VEN-003: View EOI opens details drawer', async ({ page }) => {
    await page.goto('/vendor/certified-products');
    await page.getByText(MOCK_URN).click();
    await page.getByRole('button', { name: 'View EOI' }).click();
    await expect(page.getByText('Vendor Certified Product')).toBeVisible();
  });
});

test.describe('Product Name Change @vendor', () => {
  test.beforeEach(async ({ page }) => {
    await seedVendorSession(page);
    await mockVendorProfile(page);
    await mockCertifiedList(page);
  });

  test('PNC-VEN-001: Name change request drawer opens', async ({ page }) => {
    await page.goto('/vendor/certified-products');
    await page.getByText(MOCK_URN).click();
    await page.getByRole('button', { name: 'Request product name change' }).click();
    await expect(page.getByText('Product Name Change Request')).toBeVisible();
  });

  test('PNC-VEN-002: Submit name change request', async ({ page }) => {
    let submitted = false;
    await page.route('**/api/vendor/products/requests**', async (route) => {
      if (route.request().method() === 'POST') submitted = true;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, message: 'Request submitted' }),
      });
    });
    await page.goto('/vendor/certified-products');
    await page.getByText(MOCK_URN).click();
    await page.getByRole('button', { name: 'Request product name change' }).click();
    await page.getByPlaceholder(/requested product name|new product name/i).fill('Renamed Vendor Product');
    await page.getByPlaceholder('Enter reason for product name change').fill('Certificate typo fix');
    await page.getByRole('button', { name: /submit/i }).click();
    await expect.poll(() => submitted).toBe(true);
  });
});
