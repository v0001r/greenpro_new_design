import { describe, expect, it } from "vitest";
import {
  isRead,
  isUnread,
  normalizeSeen,
  parseNotificationsListResponse,
} from "./notifications";

describe("normalizeSeen", () => {
  it("maps unseen to 0", () => {
    expect(normalizeSeen(0)).toBe(0);
    expect(normalizeSeen("0")).toBe(0);
    expect(normalizeSeen(false)).toBe(0);
  });

  it("maps seen to 1", () => {
    expect(normalizeSeen(1)).toBe(1);
    expect(normalizeSeen("1")).toBe(1);
    expect(normalizeSeen(true)).toBe(1);
  });
});

describe("parseNotificationsListResponse", () => {
  it("uses API unreadCount at root and numeric seen on rows", () => {
    const parsed = parseNotificationsListResponse({
      success: true,
      data: [
        { _id: "aaa", id: "aaa", seen: 1 },
        { _id: "bbb", id: "bbb", seen: 0 },
      ],
      totalCount: 2,
      unreadCount: 3,
      currentPage: 1,
      totalPages: 1,
    });
    expect(parsed.unreadCount).toBe(3);
    expect(parsed.items).toHaveLength(2);
    expect(parsed.items[0].seen).toBe(1);
    expect(parsed.items[1].seen).toBe(0);
    expect(isUnread(parsed.items[1])).toBe(true);
    expect(isRead(parsed.items[0])).toBe(true);
  });

  it("derives unreadCount from items when root count missing", () => {
    const parsed = parseNotificationsListResponse({
      success: true,
      data: [
        { _id: "a", seen: 1 },
        { _id: "b", seen: 0 },
        { _id: "c", seen: 0 },
      ],
      totalCount: 3,
    });
    expect(parsed.unreadCount).toBe(2);
  });
});
