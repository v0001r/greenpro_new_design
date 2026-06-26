import { describe, expect, it } from "vitest";
import {
  getVerifiedManufacturerImagePresenceError,
  MANUFACTURER_IMAGE_INVALID_TYPE_MSG,
  MANUFACTURER_IMAGE_MAX_SIZE_MSG,
  MANUFACTURER_IMAGE_REQUIRED_MSG,
  validateManufacturerImageFile,
} from "./manufacturerImageValidation";

function fileOf(
  parts: Partial<{ name: string; type: string; size: number }>
): File {
  const size = parts.size ?? 100;
  const blob = new Blob([new Uint8Array(size)], {
    type: parts.type ?? "image/png",
  });
  return new File([blob], parts.name ?? "test.png", { type: parts.type ?? "image/png" });
}

describe("getVerifiedManufacturerImagePresenceError", () => {
  it("requires an image when there is no new file and no kept existing image", () => {
    expect(
      getVerifiedManufacturerImagePresenceError({
        newImageFile: null,
        removeExistingImage: false,
        existingImageResolvedUrl: null,
      })
    ).toBe(MANUFACTURER_IMAGE_REQUIRED_MSG);
    expect(
      getVerifiedManufacturerImagePresenceError({
        newImageFile: null,
        removeExistingImage: true,
        existingImageResolvedUrl: "https://example.com/a.png",
      })
    ).toBe(MANUFACTURER_IMAGE_REQUIRED_MSG);
  });

  it("allows new file, kept existing, or replace flow", () => {
    const f = fileOf({ name: "n.png" });
    expect(
      getVerifiedManufacturerImagePresenceError({
        newImageFile: f,
        removeExistingImage: true,
        existingImageResolvedUrl: null,
      })
    ).toBeUndefined();
    expect(
      getVerifiedManufacturerImagePresenceError({
        newImageFile: null,
        removeExistingImage: false,
        existingImageResolvedUrl: "https://example.com/a.png",
      })
    ).toBeUndefined();
  });
});

describe("validateManufacturerImageFile", () => {
  it("rejects PDF by mime and extension", async () => {
    const err = await validateManufacturerImageFile(
      fileOf({ name: "doc.pdf", type: "application/pdf" })
    );
    expect(err).toBe(MANUFACTURER_IMAGE_INVALID_TYPE_MSG);
  });

  it("rejects Excel by extension", async () => {
    const err = await validateManufacturerImageFile(
      fileOf({
        name: "sheet.xlsx",
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      })
    );
    expect(err).toBe(MANUFACTURER_IMAGE_INVALID_TYPE_MSG);
  });

  it("rejects files over 5MB", async () => {
    const err = await validateManufacturerImageFile(
      fileOf({ name: "big.png", type: "image/png", size: 5 * 1024 * 1024 + 1 })
    );
    expect(err).toBe(MANUFACTURER_IMAGE_MAX_SIZE_MSG);
  });
});
