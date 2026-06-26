import { test, expect, type Page } from '@playwright/test';

const TEST_URN = 'MP-QA-URN-001';

function minimalUrnPayload(urn: string) {
  return {
    product_details: {
      _id: 'pd-mp-qa',
      productId: 90001,
      eoiNo: 'EOI-MP-QA',
      urnNo: urn,
      productName: 'QA Manufacturing Product',
      plantCount: 1,
      productDetails: 'QA',
      productType: 1,
      productStatus: 1,
      productRenewStatus: 0,
      urnStatus: 3,
      createdDate: new Date().toISOString(),
      updatedDate: new Date().toISOString(),
    },
    category: { _id: 'cat1', categoryName: 'Test Category' },
    manufacturer: {
      _id: 'mf1',
      manufacturerName: 'QA Manufacturer',
      gpInternalId: 'gp-qa',
      manufacturerInitial: 'Q',
      manufacturerStatus: 1,
    },
    vendor: {
      _id: 'v1',
      vendorName: 'QA Vendor',
      vendorEmail: 'qa.vendor@example.com',
      vendorPhone: '9999999999',
      vendorDesignation: 'Owner',
      vendorGst: '',
      vendorStatus: 1,
    },
    plants: [],
    payments: [],
    process_mp_manufacturing_units: [],
    process_manufacturing_documents: [],
  };
}

async function seedVendorSession(page: Page) {
  await page.context().addCookies([
    {
      name: 'accessToken',
      value: 'playwright-fake-access-token',
      domain: 'localhost',
      path: '/',
    },
    {
      name: 'refreshToken',
      value: 'playwright-fake-refresh-token',
      domain: 'localhost',
      path: '/',
    },
  ]);
}

/** Sidebar calls GET /api/vendor/profile; a 401 from axios clears cookies and sends users to login. */
async function mockVendorProfileActive(page: Page) {
  await page.route('**/api/vendor/profile**', async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        data: {
          vendorStatus: 1,
          vendor_status: 1,
          manufacturerStatus: 1,
          manufacturer_status: 1,
          vendorName: 'QA Vendor',
          vendorEmail: 'qa.vendor@example.com',
        },
      }),
    });
  });
}

async function mockUrnDetails(page: Page, urn: string) {
  const body = JSON.stringify(minimalUrnPayload(urn));
  await page.route('**/products/details/**', async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    if (!route.request().url().includes(encodeURIComponent(urn))) return route.continue();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body,
    });
  });
}

async function mockManufacturingSaveSuccess(page: Page) {
  await page.route(`**/process-manufacturing**`, async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true }),
    });
  });
  await page.route(`**/process-mp-manufacturing-units**`, async (route) => {
    const m = route.request().method();
    if (m !== 'POST' && m !== 'DELETE') return route.continue();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true }),
    });
  });
}

function urnDetailsPath(urn: string) {
  return `/vendor/urn-details/${encodeURIComponent(urn)}`;
}

async function openManufacturingTab(page: Page) {
  await page.goto(urnDetailsPath(TEST_URN));
  await expect(page.getByText('Loading URN details...')).toBeHidden({ timeout: 60_000 });
  const mpTab = page.getByRole('button', { name: 'MANUFACTURING PROCESS' });
  await mpTab.scrollIntoViewIfNeeded();
  await mpTab.click();
  await expect(page.getByText('Add Manufacturing Unit', { exact: false }).first()).toBeVisible();
}

function renewableSelectInFirstUnit(page: Page) {
  return page
    .getByText('Renewable Energy Utilization', { exact: true })
    .first()
    .locator('..')
    .locator('select')
    .first();
}

async function expandFirstManufacturingUnit(page: Page) {
  await page.getByRole('button', { name: /Manufacturing Unit/ }).first().click();
}

async function fillMinimalValidFirstUnit(page: Page) {
  await expandFirstManufacturingUnit(page);
  await page.getByPlaceholder('Unit A').fill('QA Plant Alpha');

  const renewableSelect = renewableSelectInFirstUnit(page);
  await renewableSelect.selectOption('no');

  const energy = page.locator('[id^="mp-table-energy-"]').first();
  await energy.getByRole('row', { name: /Production/ }).locator('input[inputmode="decimal"]').nth(0).fill('100');
  await energy.getByRole('row', { name: /Production/ }).locator('input[inputmode="decimal"]').nth(1).fill('100');
  await energy.getByRole('row', { name: /Production/ }).locator('input[inputmode="decimal"]').nth(2).fill('100');
  await energy.getByRole('row', { name: /Electricity Consumption/ }).locator('input[inputmode="decimal"]').nth(0).fill('10');
  await energy.getByRole('row', { name: /Electricity Consumption/ }).locator('input[inputmode="decimal"]').nth(1).fill('10');
  await energy.getByRole('row', { name: /Electricity Consumption/ }).locator('input[inputmode="decimal"]').nth(2).fill('10');

  const water = page.locator('[id^="mp-table-water-"]').first();
  await water.getByRole('row', { name: /Water Consumption/ }).locator('input[inputmode="decimal"]').nth(0).fill('50');
  await water.getByRole('row', { name: /Water Consumption/ }).locator('input[inputmode="decimal"]').nth(1).fill('50');
  await water.getByRole('row', { name: /Water Consumption/ }).locator('input[inputmode="decimal"]').nth(2).fill('50');
}

test.describe('Manufacturing Process tab (vendor URN)', () => {
  test.beforeEach(async ({ page }) => {
    await seedVendorSession(page);
    await mockVendorProfileActive(page);
    await mockUrnDetails(page, TEST_URN);
  });

  test('MPR-01 — page loads and Manufacturing Process tab is available', async ({ page }) => {
    await page.goto(urnDetailsPath(TEST_URN));
    await expect(page.getByText('Loading URN details...')).toBeHidden({ timeout: 60_000 });
    await expect(page.getByRole('button', { name: 'MANUFACTURING PROCESS' })).toBeVisible();
  });

  test('MPR-02 — selecting tab shows section chrome', async ({ page }) => {
    await openManufacturingTab(page);
    await expect(page.getByRole('button', { name: 'Save & Next Section' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Previous Section' })).toBeVisible();
  });

  test('MPR-02b — Save & Next with an empty form shows a validation toast', async ({ page }) => {
    await openManufacturingTab(page);
    await page.getByRole('button', { name: 'Save & Next Section' }).click();
    await expect(
      page.getByText('Please fill in at least one field in the form before continuing.')
    ).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('Manufacturing Process Saved Successfully')).toHaveCount(0);
  });

  test('MPR-03 — intro accordions expand and collapse', async ({ page }) => {
    await openManufacturingTab(page);
    const energyBtn = page.getByRole('button', { name: /Energy Efficiency - Introduction/i });
    await energyBtn.click();
    await expect(page.getByText('Reduction in specific energy consumption ≥ 10%').first()).toBeVisible();
    await energyBtn.click();
    await expect(page.getByText('Reduction in specific energy consumption ≥ 10%').first()).toBeHidden();

    const waterBtn = page.getByRole('button', { name: /Water Efficiency - Introduction/i });
    await waterBtn.click();
    await expect(page.getByText(/Harvest or capture minimum of 95%/i).first()).toBeVisible();
  });

  test('MPR-04 — manufacturing unit header toggles open state', async ({ page }) => {
    await openManufacturingTab(page);
    await expect(page.getByPlaceholder('Unit A')).toBeHidden();
    const unitHeader = page.getByRole('button', { name: /Manufacturing Unit/ }).first();
    await unitHeader.click();
    await expect(page.getByPlaceholder('Unit A')).toBeVisible();
    await unitHeader.click();
    await expect(page.getByPlaceholder('Unit A')).toBeHidden();
  });

  test('MPR-05 — Add inserts a second unit', async ({ page }) => {
    await openManufacturingTab(page);
    const addBtn = page.getByRole('button', { name: 'Add', exact: true });
    await addBtn.click();
    await expect(page.getByRole('button', { name: /Manufacturing Unit/ })).toHaveCount(2);
  });

  test('MPR-06 — short unit name does not block save (client validation removed)', async ({ page }) => {
    await mockManufacturingSaveSuccess(page);
    await openManufacturingTab(page);
    await page.getByPlaceholder('Unit A').fill('AB');
    await page.getByRole('button', { name: 'Save & Next Section' }).click();
    await expect(page.getByText('Manufacturing Process Saved Successfully')).toBeVisible({
      timeout: 20_000,
    });
  });

  test('MPR-07 — incomplete energy/water tables do not block save (client validation removed)', async ({ page }) => {
    await mockManufacturingSaveSuccess(page);
    await openManufacturingTab(page);
    await expandFirstManufacturingUnit(page);
    await page.getByPlaceholder('Unit A').fill('Valid Name');
    await page.getByRole('button', { name: 'Save & Next Section' }).click();
    await expect(page.getByText('Manufacturing Process Saved Successfully')).toBeVisible({
      timeout: 20_000,
    });
  });

  test('MPR-08 — valid save shows success toast (mocked APIs)', async ({ page }) => {
    await mockManufacturingSaveSuccess(page);
    await openManufacturingTab(page);
    await fillMinimalValidFirstUnit(page);
    await page.getByRole('button', { name: 'Save & Next Section' }).click();
    await expect(page.getByText('Manufacturing Process Saved Successfully')).toBeVisible({
      timeout: 20_000,
    });
  });

  test('MPR-09 — API error surfaces toast', async ({ page }) => {
    await page.route(`**/process-manufacturing**`, async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      await route.fulfill({
        status: 409,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Duplicate manufacturing unit name for this URN' }),
      });
    });
    await page.route(`**/process-mp-manufacturing-units**`, async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });
    await openManufacturingTab(page);
    await fillMinimalValidFirstUnit(page);
    await page.getByRole('button', { name: 'Save & Next Section' }).click();
    await expect(page.getByText(/Duplicate manufacturing unit name/i)).toBeVisible({ timeout: 20_000 });
  });

  test('MPR-10 — editing unit name updates field', async ({ page }) => {
    await openManufacturingTab(page);
    await expandFirstManufacturingUnit(page);
    const input = page.getByPlaceholder('Unit A');
    await input.fill('First Label');
    await expect(input).toHaveValue('First Label');
    await input.fill('Updated Plant Name');
    await expect(input).toHaveValue('Updated Plant Name');
  });

  test('MPR-11 — renewable selector toggles renewable tables', async ({ page }) => {
    await openManufacturingTab(page);
    await expandFirstManufacturingUnit(page);
    const renewableSelect = renewableSelectInFirstUnit(page);
    await renewableSelect.selectOption('yes');
    await expect(page.locator('[id^="mp-table-renewable-onsite-"]').first()).toBeVisible();
    await renewableSelect.selectOption('no');
    await expect(page.locator('[id^="mp-table-renewable-onsite-"]').first()).toBeHidden();
  });
});
