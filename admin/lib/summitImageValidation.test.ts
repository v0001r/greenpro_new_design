import { describe, expect, it } from "vitest";
import {
  SUMMIT_IMAGE_MAX_BYTES,
  validateSummitImageFile,
} from "./summitImageValidation";

function imageFile(size: number, name = "speaker.png"): File {
  const blob = new Blob([new Uint8Array(size)], { type: "image/png" });
  return new File([blob], name, { type: "image/png" });
}

describe("validateSummitImageFile", () => {
  it("accepts valid image files", () => {
    expect(validateSummitImageFile(imageFile(128))).toBe("");
  });

  it("rejects non-image file types", () => {
    const pdf = new File([new Uint8Array(128)], "notes.pdf", { type: "application/pdf" });
    expect(validateSummitImageFile(pdf)).toBe("Only image files are accepted.");
  });

  it("rejects images larger than 5MB", () => {
    const large = imageFile(SUMMIT_IMAGE_MAX_BYTES + 1);
    expect(validateSummitImageFile(large)).toMatch(/5MB/i);
  });
});
