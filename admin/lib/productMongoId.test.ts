import { describe, expect, it } from "vitest";
import { isValidMongoObjectId, readMongoProductIdFromApiRow } from "./productMongoId";

describe("productMongoId", () => {
  it("validates 24-char hex ObjectIds", () => {
    expect(isValidMongoObjectId("507f1f77bcf86cd799439011")).toBe(true);
    expect(isValidMongoObjectId("eoi-GPPMI003803")).toBe(false);
    expect(isValidMongoObjectId("")).toBe(false);
  });

  it("reads only valid mongo ids from api rows", () => {
    expect(
      readMongoProductIdFromApiRow({
        _id: "507f1f77bcf86cd799439011",
        eoiNo: "GPPMI003803",
      })
    ).toBe("507f1f77bcf86cd799439011");
    expect(
      readMongoProductIdFromApiRow({
        _id: "GPPMI003803",
        id: "GPPMI003803",
      })
    ).toBe("");
  });
});
