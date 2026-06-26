import type { Page } from "@playwright/test";

/** Seed admin session cookie + localStorage tokens used by admin middleware. */
export async function seedAdminSession(page: Page) {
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

/** Prevent token refresh / stray API 401s from redirecting to login during UI tests. */
export async function mockAdminAuthAndApiDefaults(page: Page) {
  const okJson = JSON.stringify({ success: true, data: [] });

  // Register first so more specific routes (added later) take precedence.
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    const type = route.request().resourceType();
    if (type === "document" || type === "stylesheet" || type === "script" || type === "font" || type === "image") {
      return route.continue();
    }
    if (url.includes("/_next/")) return route.continue();
    const isApiLike =
      url.includes("/api/") ||
      url.includes("/auth/") ||
      url.includes("/admin/") ||
      url.includes("/countries") ||
      url.includes("/states") ||
      url.includes("/categories") ||
      url.includes("gp-backend") ||
      url.includes("onrender.com");
    if (!isApiLike) return route.continue();
    await route.fulfill({ status: 200, contentType: "application/json", body: okJson });
  });

  await page.route("**/auth/refresh**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        data: { accessToken: "fake-access-token", refreshToken: "fake-refresh-token" },
      }),
    });
  });
}

/** Stub RBAC so products/summit pages load without a real backend. */
export async function mockAdminRbacFull(page: Page) {
  const staffRolesBody = JSON.stringify({
    success: true,
    data: [
      {
        vendorUserId: "u-test",
        roleId: "role-test",
        roleName: "QA Role",
        permissions: [
          "products.view",
          "products.add",
          "products.update",
          "products.delete",
          "events.view",
          "events.add",
          "events.update",
          "events.delete",
        ],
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
