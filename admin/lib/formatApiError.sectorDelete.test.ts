import { describe, expect, it } from "vitest";
import axios from "axios";
import {
  SECTOR_DELETE_ALLOCATED_TO_CATEGORIES_MSG,
  formatSectorDeleteError,
  isSectorDeleteBlockedByCategoriesMessage,
} from "./formatApiError";

describe("sector delete category association errors", () => {
  it("detects common backend block messages", () => {
    expect(
      isSectorDeleteBlockedByCategoriesMessage(
        "Sector cannot be deleted because it is associated with categories"
      )
    ).toBe(true);
    expect(
      isSectorDeleteBlockedByCategoriesMessage(
        "This sector is allocated to one or more categories"
      )
    ).toBe(true);
    expect(isSectorDeleteBlockedByCategoriesMessage("Network error")).toBe(false);
  });

  it("maps axios category-association delete failures to the standard toast", () => {
    const err = new axios.AxiosError(
      "Request failed",
      "ERR_BAD_REQUEST",
      undefined,
      undefined,
      {
        status: 400,
        statusText: "Bad Request",
        headers: {},
        config: { headers: {} },
        data: {
          message:
            "Sector cannot be deleted because it is associated with one or more categories",
        },
      }
    );

    expect(formatSectorDeleteError(err)).toBe(SECTOR_DELETE_ALLOCATED_TO_CATEGORIES_MSG);
  });
});
