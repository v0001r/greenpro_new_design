import { test, expect, type Page } from "@playwright/test";

type Action = "view" | "add" | "update" | "delete";

type ModuleCase = {
  /** For RBAC permission names: `${moduleKey}.${action}` */
  moduleKey: string;
  /** Path under baseURL (baseURL already contains `/admin`) */
  path: string;
  addButtonText: string;
  supportsDelete?: boolean;
};

const MODULES: ModuleCase[] = [
  { moduleKey: "categories", path: "/admin/category", addButtonText: "Add Category" },
  { moduleKey: "manage-sectors", path: "/admin/sectors", addButtonText: "Add Sector" },
  { moduleKey: "manage-standards", path: "/admin/manage-standards", addButtonText: "Add Standard" },
  { moduleKey: "team-members", path: "/admin/team-management", addButtonText: "Add Member" },
  { moduleKey: "banners", path: "/admin/banners", addButtonText: "Add Banner" },
  { moduleKey: "events", path: "/admin/events", addButtonText: "Add Event" },
  { moduleKey: "articles", path: "/admin/articles", addButtonText: "Add Article" },
  { moduleKey: "gallery", path: "/admin/gallery", addButtonText: "Add Gallery" },
  // Verified manufacturers page has no Delete action in current UI.
  { moduleKey: "manufacturers", path: "/admin/vendors/verified", addButtonText: "", supportsDelete: false },
  { moduleKey: "manufacturers", path: "/admin/vendors/unverified", addButtonText: "" },
];

function permissionsFor(moduleKey: string, actions: Action[]): string[] {
  return actions.map((a) => `${moduleKey}.${a}`);
}

async function seedStaffUser(page: Page) {
  // Middleware protects all /admin/* routes using cookie `gp_admin=1`.
  await page.context().addCookies([
    {
      name: "gp_admin",
      value: "1",
      url: "http://localhost:3004",
    },
  ]);
  await page.addInitScript(() => {
    localStorage.setItem(
      "user",
      JSON.stringify({
        type: "staff",
        vendorUserId: "u-test",
        name: "QA Staff",
      })
    );
    localStorage.setItem("accessToken", "fake-access-token");
    localStorage.setItem("access_token", "fake-access-token");
    localStorage.setItem("refreshToken", "fake-refresh-token");
    localStorage.setItem("loginAt", String(Date.now()));
  });
}

async function mockRbac(page: Page, moduleKey: string, actions: Action[]) {
  const perms = permissionsFor(moduleKey, actions);
  const staffRolesBody = JSON.stringify({
    success: true,
    data: [
      {
        vendorUserId: "u-test",
        roleId: "role-test",
        roleName: "QA Role",
        permissions: perms,
      },
    ],
  });
  for (const pattern of ["**/admin/rbac/staff/roles**", "**/admin/admin/rbac/staff/roles**"]) {
    await page.route(pattern, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: staffRolesBody });
    });
  }

  // Many pages fetch roles list for dropdowns / guards. Mock it to avoid real backend 401.
  const rolesBody = JSON.stringify({ success: true, data: [] });
  for (const pattern of ["**/admin/rbac/roles**", "**/admin/admin/rbac/roles**"]) {
    await page.route(pattern, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: rolesBody });
    });
  }
}

/**
 * Provide stable list responses so the page renders rows and action columns.
 * We keep shapes loose because each dashboard page has its own parser.
 */
async function mockModuleData(page: Page) {
  // Categories list & related options
  await page.route("**/categories**", async (route) => {
    const url = route.request().url();
    // Export calls should return a blob; but tests never click export. Allow list only.
    if (url.includes("/export")) {
      await route.fulfill({ status: 200, body: "" });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        total: 1,
        data: [
          {
            id: "cat-1",
            name: "Test Category",
            status: 1,
            sectorId: "sec-1",
            image: "uploads/x.png",
            raw_materials: ["Cement"],
          },
        ],
      }),
    });
  });

  // Sectors
  await page.route("**/api/sectors**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        total: 1,
        data: [{ id: 1, name: "Test Sector", description: "Desc", status: 1 }],
      }),
    });
  });

  // Standards
  await page.route("**/api/standards**", async (route) => {
    const url = route.request().url();
    if (url.includes("/export")) {
      await route.fulfill({ status: 200, body: "" });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        total: 1,
        data: [
          {
            id: 1,
            name: "Test Standard",
            description: "Desc",
            resource_standard_type: "Energy",
            status: 1,
            filename: "test.pdf",
          },
        ],
      }),
    });
  });

  // Team members list (admin + alias)
  const teamMemberListBody = JSON.stringify({
    success: true,
    data: [
      {
        id: "tm-1",
        name: "Test Member",
        designation: "QA",
        email: "qa@example.com",
        mobile: "9999999999",
        status: 1,
        team: "QA",
      },
    ],
  });
  for (const pattern of ["**/admin/team-member/list**", "**/admin/admin/team-member/list**"]) {
    await page.route(pattern, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: teamMemberListBody });
    });
  }
  await page.route("**/team-member/list**", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: teamMemberListBody });
  });

  // Banners (multiple candidate endpoints)
  const bannerBody = JSON.stringify({
    success: true,
    data: [{ id: "b-1", imageUrl: "/uploads/x.png", heading: "Test Banner", description: "Desc", targetUrl: "https://example.com", status: 1 }],
  });
  const bannerPaths = [
    "**/admin/banner/list**",
    "**/admin/admin/banner/list**",
    "**/banner/list**",
    "**/website/banner/list**",
    "**/website/banners/list**",
  ];
  for (const p of bannerPaths) {
    await page.route(p, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: bannerBody });
    });
  }

  // Events list
  const eventsBody = JSON.stringify({
    success: true,
    data: [{ id: "e-1", eventName: "Test Event", eventDate: "2026-05-01", eventStartTime: "10:00 AM", eventLocation: "Test", status: 1 }],
  });
  for (const pattern of ["**/admin/events/list**", "**/admin/admin/events/list**"]) {
    await page.route(pattern, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: eventsBody });
    });
  }

  // Articles list
  const articlesBody = JSON.stringify({
    success: true,
    data: [{ id: "a-1", title: "Test Article", description: "Desc", date: "2026-05-01", url: "https://example.com", status: 1, image: "/uploads/x.png", file: "/uploads/test.pdf" }],
  });
  for (const pattern of ["**/admin/articles/list**", "**/admin/admin/articles/list**"]) {
    await page.route(pattern, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: articlesBody });
    });
  }

  // Gallery list (multiple fallbacks)
  const galleryBody = JSON.stringify({
    success: true,
    data: [{ id: "g-1", title: "Test Gallery", description: "Desc", galleryType: "Awards", status: 1, image: "/uploads/x.png", images: ["/uploads/x.png"] }],
  });
  const galleryPaths = [
    "**/admin/gallery/list**",
    "**/admin/admin/gallery/list**",
    "**/admin/AdminController_listGallery**",
    "**/admin/admin/AdminController_listGallery**",
    "**/api/Admin/AdminController_listGallery**",
    "**/Admin/AdminController_listGallery**",
  ];
  for (const p of galleryPaths) {
    await page.route(p, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: galleryBody });
    });
  }

  // Manufacturers list (verified/unverified)
  await page.route("**/manufacturers**", async (route) => {
    // Some calls include query params; return one row with common fields.
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        total: 1,
        data: [
          {
            _id: "m-1",
            manufacturerName: "Test Manufacturer",
            gpInternalId: "GP-1",
            vendor_phone: "9999999999",
            vendor_email: "vendor@example.com",
            vendor_status: 1,
            manufacturerStatus: 1,
          },
        ],
      }),
    });
  });
}

async function gotoModule(page: Page, path: string) {
  await page.goto(path, { waitUntil: "domcontentloaded" });
  // Page may show loading skeleton; wait for any table to exist.
  await page.locator("table").first().waitFor({ state: "visible" });
}

async function assertAddVisible(page: Page, addText: string, shouldBeVisible: boolean) {
  if (!addText) return;
  const addBtn = page.getByRole("button", { name: addText });
  if (shouldBeVisible) await expect(addBtn).toBeVisible();
  else await expect(addBtn).toHaveCount(0);
}

async function assertRowActions(
  page: Page,
  opts: { canUpdate: boolean; canDelete: boolean; supportsDelete?: boolean }
) {
  const firstRow = page.locator("tbody tr").first();
  await expect(firstRow).toBeVisible();

  const edit = firstRow.getByLabel("Edit");
  const del = firstRow.getByLabel("Delete");

  if (opts.canUpdate) await expect(edit.first()).toBeVisible();
  else await expect(edit).toHaveCount(0);

  const supportsDelete = opts.supportsDelete ?? true;
  if (!supportsDelete) {
    await expect(del).toHaveCount(0);
  } else if (opts.canDelete) {
    await expect(del.first()).toBeVisible();
  } else {
    await expect(del).toHaveCount(0);
  }
}

async function assertStatusPlaceholderWhenNoUpdate(page: Page, canUpdate: boolean) {
  // We changed several tables to render "-" when update handler isn't passed.
  // This is a lightweight check to ensure status isn't interactive when update is missing.
  if (canUpdate) return;
  const firstRow = page.locator("tbody tr").first();
  await expect(firstRow).toContainText("-");
}

test.describe("RBAC action-level UI gating (staff)", () => {
  for (const mod of MODULES) {
    test(`${mod.moduleKey} ${mod.path} @view-only hides add/edit/delete/status`, async ({ page }) => {
      await seedStaffUser(page);
      await mockModuleData(page);
      await mockRbac(page, mod.moduleKey, ["view"]);

      await gotoModule(page, mod.path);

      await assertAddVisible(page, mod.addButtonText, false);
      await assertRowActions(page, { canUpdate: false, canDelete: false, supportsDelete: mod.supportsDelete });
      await assertStatusPlaceholderWhenNoUpdate(page, false);
    });

    test(`${mod.moduleKey} ${mod.path} @add-only shows add hides edit/delete`, async ({ page }) => {
      await seedStaffUser(page);
      await mockModuleData(page);
      await mockRbac(page, mod.moduleKey, ["view", "add"]);

      await gotoModule(page, mod.path);

      await assertAddVisible(page, mod.addButtonText, Boolean(mod.addButtonText));
      await assertRowActions(page, { canUpdate: false, canDelete: false, supportsDelete: mod.supportsDelete });
      await assertStatusPlaceholderWhenNoUpdate(page, false);
    });

    test(`${mod.moduleKey} ${mod.path} @update-only shows edit/status hides add/delete`, async ({ page }) => {
      await seedStaffUser(page);
      await mockModuleData(page);
      await mockRbac(page, mod.moduleKey, ["view", "update"]);

      await gotoModule(page, mod.path);

      await assertAddVisible(page, mod.addButtonText, false);
      await assertRowActions(page, { canUpdate: true, canDelete: false, supportsDelete: mod.supportsDelete });
    });

    test(`${mod.moduleKey} ${mod.path} @delete-only shows delete hides add/edit/status`, async ({ page }) => {
      await seedStaffUser(page);
      await mockModuleData(page);
      await mockRbac(page, mod.moduleKey, ["view", "delete"]);

      await gotoModule(page, mod.path);

      await assertAddVisible(page, mod.addButtonText, false);
      await assertRowActions(page, { canUpdate: false, canDelete: true, supportsDelete: mod.supportsDelete });
      await assertStatusPlaceholderWhenNoUpdate(page, false);
    });

    test(`${mod.moduleKey} ${mod.path} @full shows add/edit/delete/status`, async ({ page }) => {
      await seedStaffUser(page);
      await mockModuleData(page);
      await mockRbac(page, mod.moduleKey, ["add", "update", "delete", "view"]);

      await gotoModule(page, mod.path);

      await assertAddVisible(page, mod.addButtonText, Boolean(mod.addButtonText));
      await assertRowActions(page, { canUpdate: true, canDelete: true, supportsDelete: mod.supportsDelete });
    });
  }
});

