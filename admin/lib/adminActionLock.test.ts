import { describe, expect, it } from "vitest";
import {
  beginAdminApiActionLock,
  endAdminApiActionLock,
  isAdminActionLocked,
  shouldAdminApiRequestLock,
} from "./adminActionLock";

describe("shouldAdminApiRequestLock", () => {
  it("skips background list reads and locks mutations", () => {
    expect(
      shouldAdminApiRequestLock({
        method: "post",
        url: "/api/admin/products/list",
      })
    ).toBe(false);

    expect(
      shouldAdminApiRequestLock({
        method: "post",
        url: "/api/admin/products/export",
      })
    ).toBe(false);

    expect(
      shouldAdminApiRequestLock({
        method: "patch",
        url: "/api/admin/products/certified/abc",
      })
    ).toBe(true);

    expect(
      shouldAdminApiRequestLock({
        method: "get",
        url: "/api/admin/products/certified/abc",
      })
    ).toBe(false);
  });

  it("honours explicit skip and force flags", () => {
    expect(
      shouldAdminApiRequestLock({
        method: "post",
        url: "/api/admin/products/list",
        adminActionLock: true,
      })
    ).toBe(true);

    expect(
      shouldAdminApiRequestLock({
        method: "delete",
        url: "/product/abc",
        skipAdminActionLock: true,
      })
    ).toBe(false);
  });
});

describe("admin api lock counter", () => {
  it("tracks in-flight mutation requests", () => {
    expect(isAdminActionLocked()).toBe(false);
    beginAdminApiActionLock();
    expect(isAdminActionLocked()).toBe(true);
    endAdminApiActionLock();
    expect(isAdminActionLocked()).toBe(false);
  });
});
