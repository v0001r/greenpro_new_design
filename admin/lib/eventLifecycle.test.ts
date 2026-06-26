import { describe, expect, it } from "vitest";
import {
  eventOccursOnIsoDate,
  isEventVisibleOnWebsite,
  normalizeEventDateToIso,
} from "./eventLifecycle";

describe("eventLifecycle", () => {
  it("normalizes dd-mm-yyyy and yyyy-mm-dd dates", () => {
    expect(normalizeEventDateToIso("15-06-2026")).toBe("2026-06-15");
    expect(normalizeEventDateToIso("2026-06-15")).toBe("2026-06-15");
  });

  it("marks events inactive after the end date", () => {
    const active = isEventVisibleOnWebsite(
      { eventDate: "2026-06-10", eventEndDate: "2026-06-15", eventEndTime: "06:00 PM" },
      new Date("2026-06-15T17:59:00")
    );
    const inactive = isEventVisibleOnWebsite(
      { eventDate: "2026-06-10", eventEndDate: "2026-06-15", eventEndTime: "06:00 PM" },
      new Date("2026-06-15T18:01:00")
    );
    expect(active).toBe(true);
    expect(inactive).toBe(false);
  });

  it("matches dates that fall within the event range", () => {
    const row = { eventDate: "2026-06-10", eventEndDate: "2026-06-15" };
    expect(eventOccursOnIsoDate(row, "2026-06-12")).toBe(true);
    expect(eventOccursOnIsoDate(row, "2026-06-16")).toBe(false);
  });
});
