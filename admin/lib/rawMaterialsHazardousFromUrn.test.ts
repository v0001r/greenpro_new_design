import { describe, expect, it } from "vitest";
import { extractHazardousDetailsFromDetailsItems } from "./rawMaterialsHazardousFromUrn";

describe("rawMaterialsHazardousFromUrn", () => {
  it("reads details from array response", () => {
    expect(
      extractHazardousDetailsFromDetailsItems([
        {
          raw_materials_hazardous: [{ details: "sfsdfsdf", urnNo: "URN-1" }],
        },
      ]),
    ).toBe("sfsdfsdf");
  });

  it("reads details from object response", () => {
    expect(
      extractHazardousDetailsFromDetailsItems([
        { raw_materials_hazardous: { details: "saved text" } },
      ]),
    ).toBe("saved text");
  });
});
