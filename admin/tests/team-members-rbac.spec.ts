import { test, expect, type Page } from "@playwright/test";

type Action = "view" | "add" | "update" | "delete";

function permissionsFor(moduleKey: string, actions: Action[]): string[] {
  return actions.map((a) => `${moduleKey}.${a}`);
}

async function seedStaffUser(page: Page) {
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

async function mockRbac(page: Page, actions: Action[]) {
  const perms = permissionsFor("team-members", actions);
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
  const rolesBody = JSON.stringify({ success: true, data: [] });
  for (const pattern of ["**/admin/rbac/roles**", "**/admin/admin/rbac/roles**"]) {
    await page.route(pattern, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: rolesBody });
    });
  }
}

async function mockTeamMemberData(page: Page) {
  const teamMemberListBody = JSON.stringify({
    success: true,
    data: [
      {
        id: "tm-1",
        vendorUserId: "u-test",
        name: "Test Member",
        designation: "QA",
        email: "qa@example.com",
        mobile: "9999999999",
        status: 1,
        team: "QA",
      },
    ],
  });
  for (const pattern of ["**/admin/team-member/list**", "**/admin/admin/team-member/list**", "**/team-member/list**"]) {
    await page.route(pattern, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: teamMemberListBody });
    });
  }
}

async function gotoTeamMembers(page: Page) {
  await page.goto("/admin/team-management", { waitUntil: "domcontentloaded" });
  await page.locator("table").first().waitFor({ state: "visible" });
}

async function assertRowActions(page: Page, opts: { canUpdate: boolean; canDelete: boolean }) {
  const firstRow = page.locator("tbody tr").first();
  await expect(firstRow).toBeVisible();

  const edit = firstRow.getByLabel("Edit");
  const del = firstRow.getByLabel("Delete");

  if (opts.canUpdate) await expect(edit.first()).toBeVisible();
  else await expect(edit).toHaveCount(0);

  if (opts.canDelete) await expect(del.first()).toBeVisible();
  else await expect(del).toHaveCount(0);
}

test.describe("Team Members RBAC action-level gating", () => {
  test("@view-only hides add/edit/delete/status", async ({ page }) => {
    await seedStaffUser(page);
    await mockTeamMemberData(page);
    await mockRbac(page, ["view"]);
    await gotoTeamMembers(page);

    await expect(page.getByRole("button", { name: "Add Member" })).toHaveCount(0);
    await assertRowActions(page, { canUpdate: false, canDelete: false });
    await expect(page.locator("tbody tr").first()).toContainText("-");
  });

  test("@add-only shows add, hides edit/delete/status", async ({ page }) => {
    await seedStaffUser(page);
    await mockTeamMemberData(page);
    await mockRbac(page, ["view", "add"]);
    await gotoTeamMembers(page);

    await expect(page.getByRole("button", { name: "Add Member" })).toBeVisible();
    await assertRowActions(page, { canUpdate: false, canDelete: false });
    await expect(page.locator("tbody tr").first()).toContainText("-");
  });

  test("@update-only shows edit/status, hides add/delete", async ({ page }) => {
    await seedStaffUser(page);
    await mockTeamMemberData(page);
    await mockRbac(page, ["view", "update"]);
    await gotoTeamMembers(page);

    await expect(page.getByRole("button", { name: "Add Member" })).toHaveCount(0);
    await assertRowActions(page, { canUpdate: true, canDelete: false });
  });

  test("@delete-only shows delete, hides add/edit/status", async ({ page }) => {
    await seedStaffUser(page);
    await mockTeamMemberData(page);
    await mockRbac(page, ["view", "delete"]);
    await gotoTeamMembers(page);

    await expect(page.getByRole("button", { name: "Add Member" })).toHaveCount(0);
    await assertRowActions(page, { canUpdate: false, canDelete: true });
    await expect(page.locator("tbody tr").first()).toContainText("-");
  });

  test("@full shows add/edit/delete/status", async ({ page }) => {
    await seedStaffUser(page);
    await mockTeamMemberData(page);
    await mockRbac(page, ["view", "add", "update", "delete"]);
    await gotoTeamMembers(page);

    await expect(page.getByRole("button", { name: "Add Member" })).toBeVisible();
    await assertRowActions(page, { canUpdate: true, canDelete: true });
  });
});

