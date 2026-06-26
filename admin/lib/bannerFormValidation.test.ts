import { describe, expect, it } from "vitest";
import {
  BANNER_DESCRIPTION_MAX,
  buildBannerFormErrors,
  isStrictHttpUrl,
  plainTextFromRichHtml,
  validateBannerSequenceNumberLive,
  validateBannerTitleStrict,
} from "@/lib/bannerFormValidation";

describe("bannerFormValidation", () => {
  it("validates title required and max length", () => {
    expect(validateBannerTitleStrict("")).toBe("Heading is required.");
    expect(validateBannerTitleStrict("a".repeat(256))).toContain("150");
    expect(validateBannerTitleStrict("Valid title")).toBeNull();
  });

  it("parses rich text into plain text", () => {
    expect(plainTextFromRichHtml("<p>Hello <b>World</b></p>")).toBe("Hello World");
  });

  it("accepts valid http/https urls and rejects invalid values", () => {
    expect(isStrictHttpUrl("https://example.com")).toBe(true);
    expect(isStrictHttpUrl("example.com")).toBe(true);
    expect(isStrictHttpUrl("ftp://example.com")).toBe(false);
    expect(isStrictHttpUrl("bad value")).toBe(false);
  });

  it("builds image required error on create when image and imageUrl are missing", () => {
    const errors = buildBannerFormErrors({
      heading: "Banner A",
      description: "Desc",
      sequenceNumber: 1,
      existingBanners: [],
      requireImageOnCreate: true,
      hasImageFile: false,
      imageUrl: "",
    });
    expect(errors.image).toBe("Banner image is required.");
  });

  it("live sequence validation is format-only; duplicate is submit-time", () => {
    expect(validateBannerSequenceNumberLive("")).toBeNull();
    expect(validateBannerSequenceNumberLive("0")).toBe(
      "Sequence number must be a positive integer."
    );
    expect(validateBannerSequenceNumberLive("5")).toBeNull();
  });

  it("builds sequence number errors for invalid/duplicate sequence", () => {
    const invalid = buildBannerFormErrors({
      heading: "Banner A",
      description: "Desc",
      sequenceNumber: 0,
      existingBanners: [],
    });
    expect(invalid.targetUrl).toBe("Sequence number must be a positive integer.");

    const duplicate = buildBannerFormErrors({
      heading: "Banner B",
      description: "Desc",
      sequenceNumber: 7,
      existingBanners: [{ id: "1", heading: "Other", sequenceNumber: 7 }],
    });
    expect(duplicate.targetUrl).toBe("Sequence number already exists.");
  });

  it("builds duplicate title and description max errors", () => {
    const duplicateTitle = buildBannerFormErrors({
      heading: "Banner A",
      description: "Desc",
      sequenceNumber: 2,
      existingBanners: [{ id: "1", heading: "banner a", sequenceNumber: 1 }],
    });
    expect(duplicateTitle.heading).toBe("A banner with this title already exists.");

    const longDesc = buildBannerFormErrors({
      heading: "Unique",
      description: "x".repeat(BANNER_DESCRIPTION_MAX + 1),
      sequenceNumber: 2,
      existingBanners: [],
    });
    expect(longDesc.description).toContain("at max");
  });
});
